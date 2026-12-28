# PULSR

PULSR turns music into real-time visuals in your browser. Open a local track or press Play to try **Night Signal**. Choose from 18 visualizers, match colours to cover art, sync lyrics and export a video. You can also embed the visualizer in your own player with JavaScript or React.

[Open PULSR](https://pulsr-visualizer.vercel.app/) · [npm package](https://www.npmjs.com/package/pulsr-visualizer) · [@pulsrvisuals on X](https://x.com/pulsrvisuals)

[Run locally](#run-locally) · [Embed the widget](#add-pulsr-to-your-site) · [Contribute](https://github.com/avid-exe/PULSR/blob/main/CONTRIBUTING.md) · [Get help](https://github.com/avid-exe/PULSR/blob/main/SUPPORT.md) · [Security](https://github.com/avid-exe/PULSR/security/policy)

Press **F** for a clean fullscreen visualizer. Tap the canvas or press **Escape** to return.

## Player and studio

Press **?** to see shortcuts. Hover or drag on the seek bar to preview a time. Double-click a tuning slider to restore its default.

Drag a queue row by its grip or focus the grip and use Up and Down. The three-dot menu also lets you move or remove tracks. Turn shuffle off to restore the order. Moving a track manually makes that order the new queue.

In **Record & export**, select **Create share card** for a local PNG poster with your track title, artwork or visualizer, and palette. Choose Post (1080 × 1350) or Story (1080 × 1920). Supported devices can share the file directly.

Move a mouse over Liquid Chrome to pull the metal toward the pointer, or over 3D Vinyl to tilt the record and shift its reflections. The movement is captured in exports. Inside the Bass projects all twelve bands into a particle tunnel. The camera dives in at the start of the song. Bass hits send a wave from the vanishing point through the particles and spiral strands. In **Beat effects**, set wave strength, speed and width, tunnel twist, particles, ambient glow and camera punch. Set strength to zero to stop waves or camera punch to zero to keep a steady cruising speed. Glow stays steady through beats. Reduced motion disables hover and camera travel.

### Director Mode and interactive scenes

Under **Visualizer**, choose **Director Mode** to let the live 12-band meter select scenes. It opens on Nebula. Softer passages favour clouds and ocean, driving sections use Infinite City or Ferrofluid, and strong attacks can launch a space scene. Adjust **Cut frequency** and **Transition time** under **Beat effects**. Zero transition time makes a hard cut. The director reacts as you play. Seeking can start a different sequence. The recorder saves the chosen shots with the music and follows those decisions during export.

- **Infinite City** projects audio-driven towers along an avenue. Adjust the height and street width. Mouse movement steers the camera.
- **Ferrofluid** deforms a reflective metal surface on bass hits. Move the mouse over it and adjust spike height and count.

The player and live viewer load Three.js on demand for Liquid Chrome, Cassette, Inside the Bass, Ferrofluid, Director Mode, Wormhole, Event Horizon, Cosmic Ocean and Nebula. 3D Vinyl, Infinite City, Black Hole and Supernova use the original Canvas renderer. The recorder uses the same renderer. A browser without WebGL 2 uses the existing Canvas versions. The standalone JavaScript and React widgets keep their lightweight renderer.

### Space visualizers

Select a scene in **Visualizer**, then open **Beat effects**. Move the mouse to steer the view. The six scenes fill the player and fullscreen, and use the same palette, settings and pointer movement in recorded videos.

| Scene | Music response | Controls |
| --- | --- | --- |
| Wormhole | Bass curves a moving mesh. Strong attacks accelerate the stars. | Bend and warp |
| Black Hole | A tilted disk bends the background. Bass hits pulse the gas around the dark core and send a wave through the disk without zooming the camera. Particles spiral into the core and the background twists around it. Dolly and Roll apply zoom to the stars only. Optional dives blend into a wormhole and back. | Bass punch, gravity, lensing and dive duration |
| Supernova | The star contracts on a strong attack and ejects a shell of particles. | Blast radius and turbulence |
| Event Horizon | Bass stretches starlight around the dark core. | Gravity and star stretch |
| Cosmic Ocean | Different bands move rows of water under a reflected sun. | Wave height and choppiness |
| Nebula | Twelve translucent cloud layers respond to individual frequency bands. | Cloud depth and turbulence |

Travel speed, camera motion, particles and glow are shared across the six scenes. **Dive on drops** is off by default. Raise it to enable wormhole transitions. Larger values keep the camera in the wormhole longer. Drops are estimated from bass attacks after the first 1.6 seconds with a seven-second cooldown. Preset links include these settings. The embed options are `gravity`, `distortion`, `travelSpeed`, `drift`, `particles`, `glow` `dive` and `boom`, each from 0 to 1. Black Hole uses `boom` for bass punch. It controls disk movement, particle streaks and the extra twist on beats.

**Camera** applies Still, Drift, Dolly or Roll to the visualizer in the player and exports. Reduced motion keeps the camera still. In Cassette, use the deck keys to skip back five seconds, pause, play, stop or skip ahead five seconds.

**Canvas** captures 6.4 seconds at the playhead to create a silent six-second vertical loop (720 × 1280, 30 fps) with a 0.4-second dissolve. Near the end of a track, the start moves back to fit. Keep the tab visible. Close picture-in-picture and use a still or reactive background. Switch back to Video for clip markers, custom video backgrounds, lyrics and audio.

In Record & export, drag the two clip handles or enter timestamps. Select **Preview** to hear the selection. The size estimate uses the target bitrate and playback speed. With no end selected it assumes the rest of the track. The actual output depends on the encoder and scene. Select the red timer in the header to stop recording from outside Studio.

Select **1×** beside the colour controls to change playback speed. Drag the ruler in 0.05× steps and release to change speed, or choose a preset. On supported browsers pitch follows speed by default for smoother music playback. Enable **Keep original pitch** for vocals in the original key. This uses browser time stretching, which can introduce artifacts, particularly at extreme speeds. The preference is saved on this device and applies to previews and exports. Recording uses the selected speed and keeps Start and End in track time. The active queue row shows five live audio bands.

Interaction references from Open UI include the [speed picker](https://github.com/21ar/open-ui/blob/main/guides/shots/0606/DESIGN.md) and [sound wave](https://github.com/21ar/open-ui/blob/main/guides/shots/0768/DESIGN.md).

[Try all 18 visual styles](https://pulsr-visualizer.vercel.app/about.html) or [generate an embed](https://pulsr-visualizer.vercel.app/developers.html).

- Open multiple tracks or drop them on the player. In Queue, append songs, use the arrows to reorder, shuffle or cycle through repeat modes. Save playlist downloads an M3U8 file containing filenames in order. To restore it, add the same files and choose Load playlist. Matching uses unique filenames. Extra tracks stay at the end.
- On desktop, use the right toolbar to switch between Play queue, Visualizer, Beat effects, Background, Record & export, Live sharing and Timer & settings. On phones, tap the sliders icon to open these tools below the player. Escape or tapping the active tool closes Studio. Switch between Orbit, Waveform, Spectrum, Particles, Twin Peaks, 3D Vinyl, Liquid Chrome, Cassette, Inside the Bass, Wormhole, Black Hole, Supernova, Event Horizon, Cosmic Ocean, Nebula, Infinite City, Ferrofluid and Director Mode. Set size, bass response, a blurred cover, a custom image or a looping muted video. Tune shockwaves, glow, particle bursts and camera punch. Twin Peaks adds trails and automatic or fixed peak counts. Copy preset link shares the look in the URL. The preset excludes local media, track names and playback volume. Settings persist locally. Reopen local files and custom images after refreshing.
- Use Space, F and M for play, fullscreen and mute. The arrow keys seek five seconds or change volume when outside a control. Sleep fades the monitor volume over the last five seconds.
- Set **Start** and **End** in minutes and seconds (e.g. 0:45 to 1:10), then select **Record video** even while paused. Leave Start blank to use the playhead and End blank to stop manually. Choose MP4 (H.264/AAC) or MKV (Opus audio). If the browser lacks H.264 encoding, PULSR switches to MKV. 720p targets 60 fps at 1280 × 720 with a 10 Mbps video budget. Full HD targets 60 fps at 1920 × 1080 and 4K targets 30 fps at 3840 × 2160. Vertical swaps dimensions. Square uses 720, 1080 or 2160 pixels per side. Stop to render the captured beats, then download. Select **Cancel** on the progress card to discard a render and keep your clip settings. The × only hides the card. Custom video backgrounds and picture-in-picture use real-time capture, so frame rates depend on your device. WebCodecs and a secure connection or localhost are required. Recording captures the track before volume and mute. Use permitted audio and artwork. Keep the tab visible and record short clips, as the browser holds the recording in memory. Picture-in-picture needs a compatible browser.
- Start a live link while playing. Anyone with the link can see the visualizer. Choose OBS transparent and paste the link into an OBS Browser Source. The server relays 12 levels, palette, size, sensitivity and style, never the song, artwork or title. Remote Waveform approximates the shape from level data. Keep the sender tab visible. Links are temporary, tied to one server instance and limited to 60 viewers. A restart, network change, different server instance or deployment can interrupt viewing. Create a new link if disconnected.
- Install from your browser on HTTPS. After the first online load the player, demo and local file reader work offline. Live sharing and missing-cover lookup require a network. The opt-in lookup sends artist and title tags to [MusicBrainz](https://musicbrainz.org/) and requests artwork from the [Cover Art Archive](https://coverartarchive.org/). Availability and matches vary.

### Lyrics

**Lyrics in motion** is available in Lyrics and Record & export after loading timed lyrics. Classic keeps the original captions. Pulse accents the whole line on each word. Impact brings one word forward at a time. Echo trails the word with fading outlines. Turn off Highlight words to animate by line. Reduced motion keeps the text static between cues. The player and video use the same timing, font, glow and motion choice. The player keeps a minimum readable size on small screens. Video captions still require Include synced lyrics and the rights confirmation.

The active word glows in the selected palette colour during playback and video export. Adjust **Word glow** in Lyrics or Record & export. Both sliders control the same setting. At 0% the colour remains and the glow disappears. At 50% you get the original glow.

In **Record & export**, turn on **Include synced lyrics**. Choose one of 12 fonts or use **Upload font** next to the picker to add a TTF, OTF, WOFF or WOFF2 file up to 20 MB. Preview the result before recording. The nine bundled display fonts cover Latin text. Missing characters use system fonts. Check that your font license covers video use.

Custom fonts stay on your device in the current tab until removed or reloaded. **Reset layout** restores Sans and 50% glow while keeping imported fonts available. To unload one, select it and use **Remove custom font**.

For closely matched MP3s, PULSR checks the start of the file locally. If a cue falls inside leading silence and the extra track duration agrees, PULSR adjusts the timing and shows the correction. Tap the timing value to return to zero. Local LRC files keep their own timing.

**Highlight words** is on by default for timed lyrics. It applies to Studio, the player, fullscreen and exported captions. Turn it off for line-by-line display. PULSR uses word timestamps from LRCLIB or enhanced LRC files such as `[00:02.00]<00:02.00>North <00:02.70>East`. For lines without word timestamps, it estimates word starts from the line duration and word lengths. The estimate can drift from the vocal. Plain text has no timing.

Use only material you have the right to display or export. A lookup does not grant a license. Lyric exports require confirmation for the selected lyrics. Review [rights and reporting](https://pulsr-visualizer.vercel.app/about.html#rights) before sharing videos.

Open **Studio → Lyrics** and check the title and artist. **Find lyrics** sends those fields to [LRCLIB](https://lrclib.net/docs) only when you request it. Your audio stays local. PULSR checks duration on your device. It opens a timed match when title and artist agree and the length is within two seconds. Otherwise choose a version. Text-only results are readable in Studio without highlighting.

Tap a timed line to seek. **Earlier** and **Later** adjust the timing by 0.1 seconds. Tap the timing value to reset. **Show on player** displays the current line below the title and in fullscreen. **Open .lrc** loads a local timestamped file offline. Lyrics stay in the current session and are excluded from preset links and live sharing.

To burn the active line into a video, open **Record & export** and enable **Include synced lyrics**. This defaults to off and works independently of **Show on player**. Drag in the preview or adjust **Horizontal** and **Vertical**, then set **Text size** (50-200%). **Reset layout** restores bottom center at 100%. Long lines wrap and shrink to fit the frame. The recording uses the timing adjustment and layout in effect when you start. A paused preview may show a sample during a gap. The video leaves those gaps blank.

### Reactive backgrounds

Open **Background** and hover over an icon or focus it with the keyboard to see its name. Touch devices show the selected name. Stars is the default.

| Background | Response to music | Controls |
| --- | --- | --- |
| Grid | Lines brighten on bass hits and intersections glimmer with higher frequencies. At zero line opacity the glints remain. | Square size, line opacity |
| Liquid silk | Bass deepens the folds, mids drive the flow and treble catches the highlights. | Folds, flow speed, silk opacity |
| Topography | Bass shifts the contours while mids move the terrain and shape its ridges. | Line spacing, drift speed, line opacity |
| Dot matrix | Groups of dots pulse in size and brightness across twelve frequency bands. | Dot spacing, dot size, dot opacity |

Use **Shockwaves** in Beat effects to adjust how strongly the background ripples. Inside the Bass applies the wave to the tunnel itself. Each pattern saves its own settings locally. Reset restores just the selected pattern. Preset links and exports include the active settings. With reduced motion enabled, patterns stay still.

## Add PULSR to your site

The browser module has no runtime dependencies. Install it with npm.

```sh
npm install pulsr-visualizer
```

In a bundled app, import `createPulsr` from `pulsr-visualizer`. For plain HTML you can use the hosted ES module below. The hosted file follows the latest production build.

### Beat controls

Pass an optional `effects` object to either API. Set glow, shock, punch, particles and trails from 0 to 1. Inside the Bass also accepts waveSpeed, waveWidth and twist in the same range. Twin Peaks accepts peaks of 0 (automatic), 2, 3 or 4. The preview in the [playground](https://pulsr-visualizer.vercel.app/developers.html) generates these options for HTML, React and live badges.

```js
const effects = { glow: 0.8, shock: 0.6, punch: 0.4, particles: 0.5, trails: 0.75, peaks: 0 }
const widget = createPulsr(canvas, { analyser, variant: 'Twin Peaks', effects })
// On cleanup
widget.destroy()
```

### React

```jsx
import {Pulsr} from 'pulsr-visualizer/react'

export function PlayerBadge({analyser, artwork}) {
  return <Pulsr analyser={analyser} variant="Orbit" size={96} cover={artwork} />
}
```

Use React 18 or newer. Pass a stable analyser from your player. Both the React component and vanilla module accept Orbit, Waveform, Spectrum, Particles, Twin Peaks, 3D Vinyl, Liquid Chrome, Cassette, Inside the Bass, Wormhole, Black Hole, Supernova, Event Horizon, Cosmic Ocean, Nebula, Infinite City, Ferrofluid and Director Mode as the variant.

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

Use Node.js 24 to match CI. No account, API key or environment file is required.

```sh
git clone https://github.com/avid-exe/PULSR.git
cd PULSR
npm ci
npm start
```

Open [the player](http://127.0.0.1:4180). Run `npm run build` after edits and reload the page. Run `npm test` for the Node test suite.

Tracks with embedded artwork automatically set the record label, wave colours and background. Pick a preset to override the colours or tap the cover thumbnail to restore them. Tracks without readable artwork use the landscape and last manual preset. Artwork is read locally with music-metadata.

Press Play to hear **Night Signal**, an original loop generated in your browser. Choose Open audio or drop a file you have permission to play. Supported formats depend on your browser. Change the palette, adjust sensitivity or switch to fullscreen. Space toggles playback when focus is outside the controls.

## How it works

The Web Audio analyser produces 2,048-point FFT data. [The meter](src/audio/spectrum.js) converts decibels to power, groups the bins into twelve frequency bands and smooths their release. [The renderer](src/visualizer/ring.js) draws the spectrum and record label on a canvas. Volume and mute apply after analysis so you can watch silently.

The player runs independently of the portfolio. No account or desktop agent is required.

## Layout

| Directory | Contents |
| --- | --- |
| `src/player/` | Player HTML, styles, audio graph, queue and studio controls |
| `src/audio/` | Spectrum analysis, track metadata, artwork and the Night Signal demo |
| `src/visualizer/` | Canvas scenes, backgrounds, beat effects and ripples |
| `src/lyrics/` | Lyrics lookup, timing, caption rendering and fonts |
| `src/export/` | Clip selection, capture, frame interpolation and encoding |
| `src/live/` and `api/` | Live sharing, viewer page and WebSocket relay |
| `src/embed/` | Browser widget and React adapter |
| `src/site/` | About and Developers pages, footer and themes |
| `src/ui/` | Shared controls, effects editor and icons |
| `public/` | App icon, manifest and service worker template |
| `scripts/` and `test/` | Build script, local server and Node tests |

Run `npm run build` after editing source files. The build maps these directories to stable browser URLs in `dist/` and prepares the widget in `package/`. Both are generated. Keep local release archives in `artifacts/releases/`.

## Recording dependencies

The player loads [Mediabunny and its AAC encoder](https://github.com/Vanilagy/mediabunny) locally. See [the encoder source and rebuild instructions](https://github.com/Vanilagy/mediabunny/tree/main/packages/aac-encoder) and [license notices](https://pulsr-visualizer.vercel.app/encoder-notices.txt). The npm widget does not bundle these dependencies.

## Releases

Run `npm ci`, `npm test`, `npm run build` and `npm pack ./package`. Distribute the generated package, which includes the standalone browser module and optional React entry. The root repository also contains the player and WebSocket server.

Pushes to main deploy the site to Vercel. To publish the widget, bump the version in package.json and package-lock.json, commit the change and publish a GitHub release tagged `vX.Y.Z` matching that version. The `npm.yml` workflow checks the tag, tests the code and publishes the generated package with provenance using [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/). No static npm token is needed.

The same release triggers the [GitHub Packages mirror](https://github.com/avid-exe/PULSR/packages). See [release notes](https://github.com/avid-exe/PULSR/releases) for published versions. Features on `main` can be newer than the npm package.

## Community

Start with the [contribution guide](https://github.com/avid-exe/PULSR/blob/main/CONTRIBUTING.md) and [code of conduct](https://github.com/avid-exe/PULSR/blob/main/CODE_OF_CONDUCT.md). [Report a bug or propose a feature](https://github.com/avid-exe/PULSR/issues/new/choose). For a potential vulnerability, [report privately](https://github.com/avid-exe/PULSR/security/advisories/new).

## License

PULSR’s original source code and widget are available under the [MIT License](https://github.com/avid-exe/PULSR/blob/main/LICENSE). Keep the copyright and license notice with copies or substantial portions of the code.

The PULSR brand artwork, promotional film and previews are excluded from the code license. Third-party software, fonts and marks retain their own terms. See [third-party notices and asset credits](https://github.com/avid-exe/PULSR/blob/main/THIRD_PARTY_NOTICES.md).
