# PULSR

Play a track and watch its frequencies move a ring of light. Bass sits at the bottom, mids fill the sides and treble reaches the top.

[Open PULSR](https://pulsr-visualizer.vercel.app/) · [Download the package](https://github.com/avid-exe/PULSR/releases/latest)

Press **F** for a clean fullscreen visualizer. Tap the canvas or press **Escape** to return.

## Add PULSR to your site

The browser module has no runtime dependencies. Install the pinned package with npm.

```sh
npm install https://github.com/avid-exe/PULSR/releases/download/v0.1.0/pulsr-visualizer-0.1.0.tgz
```

In a bundled app, import `createPulsr` from `pulsr-visualizer`. For plain HTML you can use the hosted ES module below. The hosted file follows the latest production build.

### Visualize your own audio player

Put a playable file at `/song.mp3` on your site. Click Play to start the Web Audio context. Replace the optional cover path with your artwork.

```html
<canvas id="ring" style="width:180px;height:180px" aria-label="Music spectrum"></canvas>
<audio id="track" src="/song.mp3" loop></audio>
<button id="toggle">Play</button>
<script type="module">
  import {createPulsr} from 'https://pulsr-visualizer.vercel.app/pulsr.js'
  const track = document.querySelector('#track')
  const toggle = document.querySelector('#toggle')
  let context, ring
  toggle.onclick = async () => {
    if (!context) {
      context = new AudioContext()
      const analyser = context.createAnalyser()
      analyser.smoothingTimeConstant = 0
      context.createMediaElementSource(track).connect(analyser).connect(context.destination)
      ring = createPulsr(document.querySelector('#ring'), {analyser})
      ring.setCover('/cover.jpg').catch(() => {}) // optional
    }
    await context.resume()
    if (track.paused) await track.play()
    else track.pause()
    toggle.textContent = track.paused ? 'Play' : 'Pause'
  }
</script>
```

If you already have an AnalyserNode, pass it directly. Connect each audio element only once. For another origin, set `crossorigin="anonymous"` before setting the audio URL and configure CORS for both music and artwork.

### Portfolio badge with a live feed

For a small now-playing badge, place a 64px canvas next to the track title. Your server or desktop meter supplies the levels. The browser receives twelve bytes per frame, ordered from bass to treble. No song audio needs to cross the connection.

```js
import {createPulsr} from 'pulsr-visualizer'

export function mountBadge(canvas, socket, coverUrl) {
  const badge = createPulsr(canvas, {sensitivity: 1.1})
  if (coverUrl) badge.setCover(coverUrl).catch(() => {})
  socket.binaryType = 'arraybuffer'
  function update({data}) {
    if (data instanceof ArrayBuffer && data.byteLength === 12) {
      badge.push(new Uint8Array(data))
    }
  }
  socket.addEventListener('message', update)
  return () => {
    socket.removeEventListener('message', update)
    badge.destroy()
  }
}
```

Pass your own connected WebSocket. The module includes no relay, credentials or Spotify integration. Track metadata alone cannot produce live frequencies. For a local meter, `badge.push()` also accepts twelve normalized values from 0 to 1. Choose one input per canvas.

### API

- `createPulsr(canvas, options)` accepts an optional analyser, sensitivity multiplier and palette of three six-digit hex colours. Give the canvas explicit CSS width and height so it stays sharp on high-DPI displays.
- `await ring.setCover(urlOrBlob)` crops the centre and matches the colours. Pass `null` to reset.
- `ring.destroy()` disconnects observers and clears the canvas. Your application owns the audio context and socket. In React, call it in the effect cleanup.
- `createMeter(sampleRate, fftSize)` returns a function accepting decibel bins and elapsed seconds. It reuses its output array between frames.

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
