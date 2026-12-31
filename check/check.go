// Package check decides whether a recording fits a sentence or its opposite twin.
//
// It is a Go port of ear.js. Both turn sound into short fingerprints, line the
// recording up with each sentence as other voices say it, and compare distances.
// No network, no model download, standard library only.
package check

import (
	"embed"
	"encoding/binary"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"sync"
)

const (
	Rate      = 16000 // samples a second, mono
	frame     = 400   // 25 ms
	hop       = 200   // 12.5 ms
	bands     = 24
	coeffs    = 12
	fftSize   = 512
	Voices    = 4
	CutOff    = 0.006 // closer than this and the app asks instead of guessing
	trimBelow = 0.02
)

//go:embed refs/*.wav
var refFiles embed.FS

// Result is one decision. Lean above zero means the recording fits the sentence
// that has the risky word in it.
type Result struct {
	Lean    float64 `json:"lean"`
	With    float64 `json:"with"`
	Without float64 `json:"without"`
	Ask     bool    `json:"ask"`
}

type features [][]float64 // one row of 24 numbers per hop

var (
	window [frame]float64
	edges  [bands + 2]int
)

func init() {
	for i := range window {
		window[i] = .54 - .46*math.Cos(2*math.Pi*float64(i)/(frame-1))
	}
	mel := func(f float64) float64 { return 2595 * math.Log10(1+f/700) }
	hz := func(m float64) float64 { return 700 * (math.Pow(10, m/2595) - 1) }
	lo, hi := mel(100), mel(7000)
	for i := range edges {
		edges[i] = int((fftSize + 1) * hz(lo+(hi-lo)*float64(i)/(bands+1)) / Rate)
	}
}

// Check compares a recording with one sentence pair ("a" pension, "b" ration card).
// The speaker's own voice is left out; pass voice -1 for someone new.
// If snr is set, the references get the same amount of background noise.
func Check(x []float64, sentence string, voice int, snr *float64) (Result, error) {
	if sentence != "a" && sentence != "b" {
		return Result{}, fmt.Errorf("unknown sentence %q", sentence)
	}
	f := fingerprint(x)
	if f == nil {
		return Result{}, errors.New("recording is too short")
	}
	var (
		wg   sync.WaitGroup
		dist [Voices][2]float64
		fail [Voices]error
		n    float64
	)
	for v := 0; v < Voices; v++ {
		if v == voice {
			continue
		}
		n++
		for y := 0; y < 2; y++ {
			wg.Add(1)
			go func(v, y int) { // every comparison is independent, so run them side by side
				defer wg.Done()
				r, err := reference(sentence, v, y, snr)
				if err != nil {
					fail[v] = err
					return
				}
				dist[v][y] = warp(f, r)
			}(v, y)
		}
	}
	wg.Wait()
	var out Result
	for v := range dist {
		if fail[v] != nil {
			return Result{}, fail[v]
		}
		if v == voice {
			continue
		}
		without, with := dist[v][0], dist[v][1]
		out.Lean += (without - with) / (without + with) / n
		out.With += with / n
		out.Without += without / n
	}
	out.Ask = math.Abs(out.Lean) < CutOff
	return out, nil
}

var cache sync.Map // clean references never change, so keep their fingerprints

func reference(sentence string, voice, y int, snr *float64) (features, error) {
	name := fmt.Sprintf("%s%d%dr", sentence, voice, y)
	if snr == nil {
		if p, ok := cache.Load(name); ok {
			return p.(features), nil
		}
	}
	x, err := Reference(name)
	if err != nil {
		return nil, err
	}
	if snr != nil {
		return fingerprint(Noise(x, *snr, rand.New(rand.NewSource(rand.Int63())))), nil
	}
	p := fingerprint(x)
	cache.Store(name, p)
	return p, nil
}

// Reference returns one built-in recording, trimmed, such as "a21r".
func Reference(name string) ([]float64, error) {
	b, err := refFiles.ReadFile("refs/" + name + ".wav")
	if err != nil {
		return nil, err
	}
	if len(b) < 44 {
		return nil, fmt.Errorf("%s: not a wav file", name)
	}
	return Trim(PCM(b[44:])), nil
}

// PCM turns 16-bit little-endian samples into numbers from -1 to 1.
func PCM(b []byte) []float64 {
	x := make([]float64, len(b)/2)
	for i := range x {
		x[i] = float64(int16(binary.LittleEndian.Uint16(b[2*i:]))) / 32768
	}
	return x
}

// Trim cuts the silence at both ends.
func Trim(x []float64) []float64 {
	peak := 0.
	for _, v := range x {
		peak = math.Max(peak, math.Abs(v))
	}
	i, j := 0, len(x)-1
	for i < j && math.Abs(x[i]) < peak*trimBelow {
		i++
	}
	for j > i && math.Abs(x[j]) < peak*trimBelow {
		j--
	}
	if j < i {
		return nil
	}
	return x[i:j]
}

// Noise adds a low, rumbling hiss at the given signal-to-noise ratio in dB.
func Noise(x []float64, snr float64, r *rand.Rand) []float64 {
	p, q, a := 0., 0., 0.
	n := make([]float64, len(x))
	for i, v := range x {
		p += v * v
		a = .75*a + (r.Float64() + r.Float64() + r.Float64() - 1.5)
		n[i] = a
		q += a * a
	}
	if q == 0 {
		return x
	}
	g := math.Sqrt(p / (q * math.Pow(10, snr/10)))
	for i := range n {
		n[i] = x[i] + n[i]*g
	}
	return n
}

// fingerprint: log-mel cepstra, evened out over the recording, plus how they change.
func fingerprint(x []float64) features {
	var c features
	for s := 0; s+frame <= len(x); s += hop {
		var re, im [fftSize]float64
		for i := 0; i < frame; i++ {
			prev := 0.
			if s+i > 0 {
				prev = x[s+i-1]
			}
			re[i] = (x[s+i] - .97*prev) * window[i]
		}
		fft(&re, &im)
		var e [bands]float64
		for b := range e {
			lo, mid, hi := edges[b], edges[b+1], edges[b+2]
			v := 0.
			for k := lo; k < hi; k++ {
				w := 0.
				if k < mid {
					w = float64(k-lo) / math.Max(1, float64(mid-lo))
				} else {
					w = float64(hi-k) / math.Max(1, float64(hi-mid))
				}
				v += w * (re[k]*re[k] + im[k]*im[k])
			}
			e[b] = math.Log(v + 1e-3)
		}
		row := make([]float64, coeffs, coeffs*2)
		for q := range row {
			for j, v := range e {
				row[q] += v * math.Cos(math.Pi*float64(q+1)*(float64(j)+.5)/bands)
			}
		}
		c = append(c, row)
	}
	if len(c) == 0 {
		return nil
	}
	t := float64(len(c))
	for q := 0; q < coeffs; q++ {
		m, s := 0., 0.
		for _, r := range c {
			m += r[q] / t
		}
		for _, r := range c {
			s += (r[q] - m) * (r[q] - m)
		}
		s = math.Sqrt(s/t) + 1e-6
		for _, r := range c {
			r[q] = (r[q] - m) / s
		}
	}
	out := make(features, len(c))
	for i, r := range c {
		a, b := c[max0(i-1)], c[minInt(len(c)-1, i+1)]
		row := append(make([]float64, 0, coeffs*2), r...)
		for q := 0; q < coeffs; q++ {
			row = append(row, b[q]-a[q])
		}
		out[i] = row
	}
	return out
}

// warp is dynamic time warping: how far apart two recordings are once one is
// stretched to match the other's speed.
func warp(x, y features) float64 {
	const far = 1e9
	n, m := len(x), len(y)
	prev, cur := make([]float64, m+1), make([]float64, m+1)
	for j := 1; j <= m; j++ {
		prev[j] = far
	}
	for i := 0; i < n; i++ {
		cur[0] = far
		for j := 1; j <= m; j++ {
			d := 0.
			for k, v := range x[i] {
				z := v - y[j-1][k]
				d += z * z
			}
			d = math.Sqrt(d)
			cur[j] = math.Min(math.Min(prev[j]+d, cur[j-1]+d), prev[j-1]+2*d)
		}
		prev, cur = cur, prev
	}
	return prev[m] / float64(n+m)
}

func fft(re, im *[fftSize]float64) {
	for i, j := 1, 0; i < fftSize; i++ {
		b := fftSize >> 1
		for ; j&b != 0; b >>= 1 {
			j ^= b
		}
		j ^= b
		if i < j {
			re[i], re[j] = re[j], re[i]
			im[i], im[j] = im[j], im[i]
		}
	}
	for l := 2; l <= fftSize; l <<= 1 {
		wi, wr := math.Sincos(-2 * math.Pi / float64(l))
		for i := 0; i < fftSize; i += l {
			cr, ci := 1., 0.
			for k := 0; k < l/2; k++ {
				p, q := i+k, i+k+l/2
				tr, ti := re[q]*cr-im[q]*ci, re[q]*ci+im[q]*cr
				re[q], im[q] = re[p]-tr, im[p]-ti
				re[p] += tr
				im[p] += ti
				cr, ci = cr*wr-ci*wi, cr*wi+ci*wr
			}
		}
	}
}

func max0(a int) int {
	if a < 0 {
		return 0
	}
	return a
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}
