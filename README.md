# Colorbet Studio

A multilingual text → IPA → color visualization experiment inspired by Vitaly Vetash's Colorbet (1983).

## Run locally

No paid API, account, JavaScript dependencies, or Python packages are required. Python 3.10+ and eSpeak NG are needed for automatic text transcription.

**macOS**
```sh
brew install espeak-ng
python3 server.py
```

**Ubuntu / Debian**
```sh
sudo apt update
sudo apt install espeak-ng
python3 server.py
```

Open http://127.0.0.1:8000. If Homebrew cannot find the formula, see the upstream eSpeak NG installation instructions (linked below), or use Docker. Windows users can use WSL or Docker; a native eSpeak NG executable on PATH can also be used.

**Docker**
```sh
docker build -t colorbet-studio .
docker run --rm -p 127.0.0.1:8000:8000 colorbet-studio
```

Without eSpeak installed, you can still run `python3 server.py`, try curated examples, and visualize any manually entered IPA. The site does not invent a transcription when the engine is unavailable. For static-only deployment, serve the contents of `static/` via an HTTP server; text conversion requires the backend.

## Use

- Select a language or accent, type a phrase, and click Visualize phrase (or Ctrl/Cmd+Enter).
- Select IPA to bypass automatic transcription and enter IPA directly.
- Hover or focus on a color to see its phonetic symbol, HEX code, and width rules.
- Change weighting and texture, copy the IPA, or save the result as a PNG.
- Examples are curated broad transcriptions; they are not live eSpeak output.

## Architecture

```
colorbet-studio/
├── server.py             # Standard-library HTTP server + eSpeak subprocess
├── Dockerfile
├── package.json          # Optional Node test commands; no dependencies
├── static/
│   ├── index.html        # UI
│   ├── style.css         # Responsive visual design
│   ├── palette.js        # IPA tokenization, digital palette, width rules
│   └── app.js            # API requests, rendering, PNG export
└── tests/
    ├── palette.test.js
    └── test_server.py
```

### API

POST /api/transcribe with JSON:
```json
{"text":"bonjour le monde","voice":"fr-fr"}
```
Returns an object with an `ipa` string or an `error` message. GET /api/health returns whether a speech engine executable is available. No API key; text goes only to the running project server. The maximum phrase length is 600 characters. Languages supported in the UI are English (US/UK), French, Russian, German, Spanish, Italian, Brazilian Portuguese, Japanese, Mandarin, Dutch, Ukrainian and Polish. Installed voice support may vary by eSpeak version.

## Mapping and linguistic assumptions

The HEX values in palette.js are an original digital approximation derived from the verbal descriptions of Vetash's color model. They are **not** sampled from or asserted identical to Vetash's original chart. Three anchor hues are red /a/, blue /i/, green /u/. Consonants borrow hues from articulator-related vowel regions, with distinct voicing/manner shades. Unmapped bases are visibly gray. Diacritics, ties and common affricates are handled, but this is not a comprehensive IPA parser; tones are retained in the raw transcription but not mapped to color. Adjacent vowel symbols are separate bands unless tied. Untied ambiguous affricates are heuristically grouped. Stress marks are attached to the next vowel within the same group.

Weighting:
- ordinary consonant 1, vowel 2;
- first consonant 2, first vowel 3 (replacing ordinary width);
- primary-stressed vowels ×1.5;
- unstressed /ə/ and /ɐ/ ×0.5 (heuristic; reductions depend on language);
- long consonants and /f, ɕ/ ×1.5 (as an interpretation of Vetash's examples, not measured rarity);
- Russian explicitly palatalized consonants darkened by 28%;
- all widths equal when weighting is off.

Rules compound where applicable. Textural effects are optional interpretations. PNG export is a fixed-size visual composition with approximated CSS textures. Long phrases have small bands; use short phrases for legible individual sound labels.

eSpeak NG is a rule/dictionary-based speech synthesizer, not a professional phonetic annotator. Voice, language, pronunciation, stress, liaison, reduction, foreign names and word grouping may differ from actual spoken usage; raw IPA groups do not necessarily align one-to-one with written words. For research-quality analysis, verify or replace the transcription. You can change every color and weighting rule in `static/palette.js`.

## Sources

- Vitaly Vetash, Colorbet: https://www.omniglot.com/conscripts/colorbet.php
- Vetash's Linguo-Graphic: https://astrolingua.ru/LINGRAF/lingraph.htm
- eSpeak NG: https://github.com/espeak-ng/espeak-ng
- CLI options: https://github.com/espeak-ng/espeak-ng/blob/master/src/espeak-ng.1.ronn

This is an independent implementation; no original artwork from the Colorbet site is bundled.

## Tests

```sh
npm test
python3 -m unittest discover -s tests
```
The Python tests mock eSpeak invocation, and do not validate actual pronunciation. For an end-to-end smoke test after installation, start the server and run:
```sh
curl -X POST http://127.0.0.1:8000/api/transcribe \
  -H 'Content-Type: application/json' \
  -d '{"text":"hello world","voice":"en-us"}'
```
For public hosting, use a production reverse proxy/server and request rate limiting; the included server is intended for local development.
