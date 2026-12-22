# PULSR

Play a track and watch its frequencies move a ring of light. Bass sits at the bottom, mids fill the sides and treble reaches the top.

[Open PULSR](https://pulsr-visualizer.vercel.app/) · [Download the package](https://github.com/avid-exe/PULSR/releases/latest)

Press **F** for a clean fullscreen visualizer. Tap the canvas or press **Escape** to return.

## Player and studio

[Try the five visual styles](https://pulsr-visualizer.vercel.app/about.html) or [generate an embed](https://pulsr-visualizer.vercel.app/developers.html).

- Open multiple tracks or drop them on the player. In Queue, append songs, use the arrows to reorder, shuffle or cycle through repeat modes. Files and the queue stay in the tab.
- Open Studio using the sliders icon. Switch between Orbit, Waveform, Spectrum, Particles and Twin Peaks. Set size, bass response, a blurred cover or a custom image. Settings persist locally. Reopen local files and custom images after refreshing.
- Use Space, F and M for play, fullscreen and mute. The arrow keys seek five seconds or change volume when outside a control. Sleep fades the monitor volume over the last five seconds.
- Start playback before selecting **Record video**. Stop and download to save a 720p WebM or MP4, depending on browser support. Recording captures the track before volume and mute. Use permitted audio and artwork. Keep the tab visible and record short clips, as the browser holds the recording in memory. Picture-in-picture needs a compatible browser.
- Start a live link while playing. Anyone with the link can see the visualizer. Choose OBS transparent and paste the link into an OBS Browser Source. The server relays 12 levels, palette, size, sensitivity and style, never the song, artwork or title. Remote Waveform approximates the shape from level data. Keep the sender tab visible. Links are temporary, tied to one server instance and limited to 60 viewers. A restart, network change, different server instance or deployment can interrupt viewing. Create a new link if disconnected.
- Install from your browser on HTTPS. After the first online load the player, demo and local file reader work offline. Live sharing and missing-cover lookup require a network. The opt-in lookup sends artist and title tags to [MusicBrainz](https://musicbrainz.org/) and requests artwork from the [Cover Art Archive](https://coverartarchive.org/). Availability and matches vary.

## Add PULSR to your site

The browser module has no runtime dependencies. Install the pinned package with npm.

```sh
npm install https://github.com/avid-exe/PULSR/releases/download/v0.2.1/pulsr-visualizer-0.2.1.tgz
```

In a bundled app, import `createPulsr` from `pulsr-visualizer`. For plain HTML you can use the hosted ES module below. The hosted file follows the latest production build.

### React

```jsx
import {Pulsr} from 'pulsr-visualizer/react'

export function PlayerBadge({analyser, artwork}) {
  return <Pulsr analyser={analyser} variant="Orbit" size={96} cover={artwork} />
}
```

Use React 18 or newer. Pass a stable analyser from your player. Both the React component and vanilla module accept Orbit, Waveform, Spectrum, Particles and Twin Peaks as the variant.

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

The player runs independently of the portfolio. No account or desktop agent is required.

## Layout

- `index.html` and `src/style.css` define the player.
- `src/app.js` connects the audio graph and controls.
- `src/demo.js` synthesizes the sample loop.
- `server.js` serves the production build and local relay on loopback. Rebuild after edits.

- `test/` contains the Node test suite.

## Releases

Run `npm ci`, `npm test`, `npm run build` and `npm pack ./package`. Distribute the generated package, which includes the standalone browser module and optional React entry. The root repository also contains the player and WebSocket server.

Main pushes deploy to Vercel. GitHub records a Production deployment after checking the commit status and live assets. For [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/), first publish the generated package from a verified npm account with two-factor authentication. Connect the package to GitHub Actions for `avid-exe/PULSR` and workflow `npm.yml`, then set the repository variable `NPM_TRUSTED=true`. Publish a GitHub release with a tag matching the package version. The workflow verifies the version, tests and builds before publishing with provenance. No static npm token is needed.
