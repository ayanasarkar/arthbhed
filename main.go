// Command arthbhed serves the ArthBhed demo and runs its sound check in Go.
//
//	go run .            then open http://localhost:8080
//	go run . -table     checks the built-in recordings and prints a table
package main

import (
	"embed"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"log"
	"mime"
	"net/http"
	"os"
	"strconv"
	"strings"
	"text/tabwriter"
	"time"

	"github.com/ayanasarkar/arthbhed/check"
)

//go:embed *.html *.css *.js results.json manifest.webmanifest audio live fonts icons screens
var site embed.FS

const maxBody = 1 << 20 // about 30 seconds of sound

func main() {
	addr := flag.String("addr", "localhost:8080", "where to listen")
	table := flag.Bool("table", false, "check the built-in recordings and exit")
	flag.Parse()
	if *table {
		if err := printTable(os.Stdout); err != nil {
			log.Fatal(err)
		}
		return
	}
	if p := os.Getenv("PORT"); p != "" { // set by most hosting services
		*addr = ":" + p
	}
	srv := &http.Server{Addr: *addr, Handler: routes(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 20 * time.Second, WriteTimeout: 30 * time.Second}
	log.Printf("ArthBhed is running at http://%s", strings.Replace(*addr, "0.0.0.0", "localhost", 1))
	if err := srv.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}

func routes() http.Handler {
	// Windows can report the wrong type for these, so name them here.
	for ext, t := range map[string]string{".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".mp3": "audio/mpeg", ".woff2": "font/woff2"} {
		_ = mime.AddExtensionType(ext, t)
	}
	mux := http.NewServeMux()
	files := http.FileServer(http.FS(site))
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/":
			page(w, "index.html")
			return
		case "/demo.html":
			page(w, "demo.html")
			return
		}
		files.ServeHTTP(w, r)
	})
	mux.HandleFunc("/api/check", handleCheck)
	return mux
}

// page marks the HTML so the browser knows it can send its checks to Go.
func page(w http.ResponseWriter, name string) {
	b, err := site.ReadFile(name)
	if err != nil {
		http.Error(w, "page missing", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	io.WriteString(w, strings.Replace(string(b), "<html ", `<html data-go `, 1))
}

// handleCheck takes 16-bit, 16 kHz mono samples and answers with one decision.
//
//	POST /api/check?say=a&voice=2&noise=12
func handleCheck(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		http.Error(w, "send a recording with POST", http.StatusMethodNotAllowed)
		return
	}
	q := r.URL.Query()
	voice := -1
	if s := q.Get("voice"); s != "" {
		v, err := strconv.Atoi(s)
		if err != nil || v < -1 || v >= check.Voices {
			http.Error(w, "voice must be a number from -1 to 3", http.StatusBadRequest)
			return
		}
		voice = v
	}
	var snr *float64
	if s := q.Get("noise"); s != "" {
		v, err := strconv.ParseFloat(s, 64)
		if err != nil || !(v >= -20 && v <= 60) {
			http.Error(w, "noise must be a level from -20 to 60 dB", http.StatusBadRequest)
			return
		}
		snr = &v
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBody))
	if err != nil {
		http.Error(w, "recording is too long", http.StatusRequestEntityTooLarge)
		return
	}
	start := time.Now()
	res, err := check.Check(check.PCM(body), q.Get("say"), voice, snr)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(struct {
		check.Result
		Ms float64 `json:"ms"`
	}{res, float64(time.Since(start).Microseconds()) / 1000})
}

func printTable(out io.Writer) error {
	tw := tabwriter.NewWriter(out, 0, 0, 3, ' ', 0)
	fmt.Fprintln(tw, "SENTENCE\tVOICE\tSAID \"DON'T\"\tLEAN\tDECISION")
	for _, s := range []string{"a", "b"} {
		for v := 0; v < check.Voices; v++ {
			for y := 1; y >= 0; y-- {
				x, err := check.Reference(fmt.Sprintf("%s%d%dr", s, v, y))
				if err != nil {
					return err
				}
				res, err := check.Check(x, s, v, nil)
				if err != nil {
					return err
				}
				d := "right"
				if res.Ask {
					d = "asks"
				} else if (res.Lean > 0) != (y == 1) {
					d = "WRONG"
				}
				fmt.Fprintf(tw, "%s\t%d\t%v\t%+.4f\t%s\n", map[string]string{"a": "pension", "b": "ration card"}[s], v+1, y == 1, res.Lean, d)
			}
		}
	}
	return tw.Flush()
}
