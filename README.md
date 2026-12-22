# PULSR

Play a track and watch its frequencies move a ring of light. Bass sits at the bottom, mids fill the sides and treble reaches the top.

## Run locally

With Node.js 20 or newer, run `npm ci` once, then `npm start` and open [PULSR](http://127.0.0.1:4180). Startup bundles the metadata reader locally. Run `npm test` to check the meter and palette.

Tracks with embedded artwork automatically set the record label, wave colours and background. Pick a preset to override the colours or tap the cover thumbnail to restore them. Tracks without readable artwork use the landscape and last manual preset. Artwork is read locally with music-metadata.

Press Play to hear **Night Signal**, an original loop generated in your browser. Choose Open audio or drop a file you have permission to play. Supported formats depend on your browser. Change the palette, adjust sensitivity or switch to fullscreen. Space toggles playback when focus is outside the controls.

## How it works

The Web Audio analyser produces 2,048-point FFT data. [The meter](src/spectrum.js) converts decibels to power, groups the bins into twelve frequency bands and smooths their release. [The renderer](src/ring.js) draws the spectrum and record label on a canvas. Volume and mute apply after analysis so you can watch silently.

Audio stays in the browser. There are no accounts, uploads, streaming integrations, desktop agents or remote listeners. This project runs independently of the portfolio.

## Layout

- `index.html` and `src/style.css` define the player.
- `src/app.js` connects the audio graph and controls.
- `src/demo.js` synthesizes the sample loop.
- `server.js` serves the app on loopback only.
- `test/` contains the Node test suite.
