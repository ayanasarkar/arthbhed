# ArthBhed (अर्थभेद)

A voice keyboard for Bhojpuri and Awadhi. When one word could reverse your message, it plays both meanings and lets you pick, before anything is sent.

![ArthBhed home page](screens/home.png)

**Live site:** https://ayanasarkar.github.io/arthbhed/  
**Voice chat:** https://ayanasarkar.github.io/arthbhed/demo.html

This repository is the web prototype and its sound check. The Android keyboard is not built yet.

## Why

जिन means "don't" in Bhojpuri. In Hindi it means "who". A keyboard trained on Hindi can turn "don't stop my pension" into "stop my pension".

## The voice chat

![The voice chat asks which meaning you meant](screens/app-laptop.png)

Pick a chat, tap the mic and hear someone speak. The app compares both meanings, then types the message or asks with two pictures. You can hear it, change it or send it.

- **Pension and Ration card** run the real sound check on recordings. Each tap plays the next person, and the ration chat includes one recording it gets wrong, so you can see how a mistake looks.
- **Form and Date** are scripted, and the screen says so.

## Install it

Open the live site and press **Install app**. It gets its own icon, opens full screen and works offline (under 2 MB). On iPhone, use Share, then Add to Home Screen. This installs the demo, not the keyboard.

## Run it

**With Go** (1.21 or newer). The page then sends its checks to the Go server.

```
go run .
```

Open http://localhost:8080 and turn your sound on.

**Without Go.** The same check runs in your browser. Start any small web server in this folder:

```
py -m http.server 8000
```

Open http://localhost:8000. Opening `index.html` by double-clicking does not work, because browsers block the sound files.

## What is in the folder

| Path | What it is |
| --- | --- |
| `main.go` | Web server and API in Go |
| `check/` | The sound check in Go, with tests and 16 reference recordings |
| `ear.js` | The same check for the browser |
| `demo.html`, `demo.css`, `demo.js` | The full-screen voice chat |
| `app.js` | The home page: sound check screen and 96-recording chart |
| `core.js` | Shared stories, sounds and check |
| `manifest.webmanifest`, `sw.js`, `install.js`, `icons/` | Installing and offline use |
| `fx.js` | Everything drawn with moving dots |
| `index.html`, `style.css` | The home page, light and dark |
| `results.json` | A saved run of all 96 recordings |
| `audio/`, `live/` | Spoken lines and test recordings |

## How the sound check works

1. It turns a recording into short sound fingerprints: 12 mel-cepstral numbers, 80 times a second, plus how they change.
2. It lines the recording up with two sentences, one with "don't" and one without, spoken by the other three voices. This uses dynamic time warping.
3. If one sentence is clearly closer, it types that one. If they are too close, it asks.

## Results so far

96 recordings: 4 voices, 2 sentences each with and without "don't", 2 speeds, 3 noise levels.

| | Quiet | Street | Very loud | All |
| --- | --- | --- | --- | --- |
| Typed correctly | 19 | 11 | 7 | 37 |
| Asked first | 12 | 21 | 24 | 57 |
| Typed wrong | 1 | 0 | 1 | 2 |

This is the saved run. Repeat runs gave 34 to 40 typed correctly and 1 or 2 wrong, because the added noise is random.

## The Go API

`POST /api/check?say=a&voice=2&noise=12` with 16-bit, 16 kHz mono samples as the body.

- `say`: `a` for the pension sentence, `b` for the ration card
- `voice`: 0 to 3 leaves that built-in voice out of the comparison, -1 uses all four
- `noise`: optional, adds noise to the references at this level in dB

```json
{"lean": 0.0059, "with": 4.124, "without": 4.170, "ask": true, "ms": 16.0}
```

```
go test ./...        # includes a test that Go and the browser agree
go run . -table      # check the built-in recordings and print a table
```

## What works and what does not

- **Works:** the check on all 32 recordings at three noise levels, the chart and cut-off slider, and not asking again after the same answer twice.
- **Works:** the voice chat, installing it and using it offline.
- **Scripted:** the four guided scenes, the Form and Date chats, and every office reply. The mistake under "Ordinary typing" is an example, not a test of any real app.
- **Not built:** listening to your own voice, speech to text, and the Android keyboard.

## Known limits

- All voices are computer-made Hindi voices from one voice maker reading Bhojpuri and Awadhi. Real speakers will be harder.
- The cut-off was chosen on these same recordings, so a fresh test may score lower.
- It asks too often: 12 of 32 even in quiet. The target is 1 in 10.
- Native speakers still need to check the lines.

## Credits

- Voices made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0
- Type: [Anek](https://github.com/EkType/Anek) by Ek Type and [Instrument Sans](https://github.com/Instrument/instrument-sans), SIL Open Font License 1.1
- Motion: Particles, Ripple and Number Ticker from [Magic UI](https://github.com/magicuidesign/magicui), found on 21st.dev, MIT licence. Rewritten here in plain JavaScript and CSS, with changes
- Icons: [Lucide](https://lucide.dev), ISC licence
- Design and code drafted with Claude
