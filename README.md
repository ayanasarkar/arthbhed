# ArthBhed (अर्थभेद)

A phone keyboard idea for Bhojpuri and Awadhi speakers. When a dialect word could reverse the meaning of a message, it asks one short question before anything is sent.

This folder is the web demo. It is not the Android app.

## Run it

Browsers block the sound files if you open `index.html` by double-clicking, so start a small local server first.

1. Open a terminal in this folder.
2. Run `py -m http.server 8000` on Windows, or `python3 -m http.server 8000` on Mac and Linux.
3. Open http://localhost:8000 and turn your sound on.

There is nothing to install apart from Python, and no build step.

## What is in the folder

| Path | What it is |
| --- | --- |
| `index.html` | The whole demo: screens, scenes and logic |
| `ear.js` | The sound check that compares a recording with two opposite sentences |
| `audio/` | 29 spoken lines for the scenes |
| `live/` | 48 recordings used by the Live scene and the 96-recording test |
| `fonts/` | Anek Devanagari and Anek Latin |
| `screens/` | Six PNG images of the app design |
| `licenses/` | Licences for the font and icons |

## What works and what is scripted

- **Working:** the Live scene and "Run 96 tests". Both run `ear.js` in the browser.
- **Working:** the app stops asking after the same answer twice. It forgets when the page reloads.
- **Scripted:** the Pension, Ration, Form and Date scenes, and every office reply.
- **Not built:** listening to your own voice, speech to text, the Android keyboard and offline use on a phone.

The mistake shown under "Ordinary typing" is an example, not a test of any real app.

## How the sound check works

1. It turns each recording into a series of short sound fingerprints.
2. It lines the recording up with two sentences, one with "don't" and one without, as spoken by the other three voices.
3. If one sentence is clearly closer, it picks that one. If they are too close, it asks.

The cut-off is `SURE` in `index.html`. A higher number asks more often and makes fewer silent mistakes.

## Known limits

- All voices are computer-made by one voice maker. Real speakers will be harder.
- The cut-off was chosen on these same recordings, so a fresh test may score lower.
- It asks about 1 time in 3 even in quiet. The target is 1 in 10.
- The Bhojpuri and Awadhi lines still need checking by native speakers.

## Credits

- Voices made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0
- Typeface: [Anek](https://github.com/EkType/Anek) by Ek Type, SIL Open Font License 1.1
- Icons: [Lucide](https://lucide.dev), ISC licence
- Design and code drafted with Claude
