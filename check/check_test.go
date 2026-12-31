package check

import (
	"math"
	"math/rand"
	"testing"
)

// Numbers from ear.js on the same samples. Go and the browser must agree.
var fromBrowser = map[string]float64{
	"a01r": 0.009862,
	"a00r": 1e-05,
	"a11r": 0.006633,
	"a10r": -0.003071,
	"a21r": 0.0058,
	"a20r": -0.012377,
	"a31r": 0.012213,
	"a30r": -0.001312,
	"b01r": 0.006475,
	"b00r": -0.012236,
	"b11r": 0.006116,
	"b10r": -0.010136,
	"b21r": 0.015398,
	"b20r": 0.000516,
	"b31r": 0.018688,
	"b30r": 0.006838,
}

func TestMatchesBrowser(t *testing.T) {
	for name, want := range fromBrowser {
		x, err := Reference(name)
		if err != nil {
			t.Fatal(err)
		}
		got, err := Check(x, name[:1], int(name[1]-'0'), nil)
		if err != nil {
			t.Fatal(err)
		}
		if math.Abs(got.Lean-want) > 1e-4 {
			t.Errorf("%s: Go says %.6f, browser says %.6f", name, got.Lean, want)
		}
	}
}

func TestSameRecordingIsClosest(t *testing.T) {
	x, err := Reference("a11r")
	if err != nil {
		t.Fatal(err)
	}
	f := fingerprint(x)
	if d := warp(f, f); d > 1e-9 {
		t.Errorf("a recording should be 0 away from itself, got %g", d)
	}
}

func TestNoiseHitsItsLevel(t *testing.T) {
	x, err := Reference("b01r")
	if err != nil {
		t.Fatal(err)
	}
	y := Noise(x, 12, rand.New(rand.NewSource(1)))
	var signal, noise float64
	for i := range x {
		signal += x[i] * x[i]
		noise += (y[i] - x[i]) * (y[i] - x[i])
	}
	if got := 10 * math.Log10(signal/noise); math.Abs(got-12) > .01 {
		t.Errorf("wanted 12 dB, got %.2f", got)
	}
}

func TestBadInput(t *testing.T) {
	if _, err := Check(make([]float64, 10), "a", 0, nil); err == nil {
		t.Error("a tiny recording should be refused")
	}
	if _, err := Check(make([]float64, Rate), "z", 0, nil); err == nil {
		t.Error("an unknown sentence should be refused")
	}
	if r, err := Check(make([]float64, Rate), "a", -1, nil); err != nil || math.IsNaN(r.Lean) {
		t.Errorf("silence should not break it: %+v %v", r, err)
	}
}

func BenchmarkCheck(b *testing.B) {
	x, _ := Reference("a21r")
	for i := 0; i < b.N; i++ {
		if _, err := Check(x, "a", 2, nil); err != nil {
			b.Fatal(err)
		}
	}
}
