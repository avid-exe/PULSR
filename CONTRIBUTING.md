# Contributing to PULSR

Try the [player](https://pulsr-visualizer.vercel.app/) or [widget builder](https://pulsr-visualizer.vercel.app/developers.html) first. A useful bug report can be as simple as a browser version and three steps that reproduce the problem with the built-in track.

Read the [code of conduct](CODE_OF_CONDUCT.md). Use the [private security channel](SECURITY.md) for vulnerabilities.

## Pick a change

Search [existing issues](https://github.com/avid-exe/PULSR/issues) before opening one. Small fixes can go straight to a pull request. For a new scene, a public API change or a new external service, describe the user experience and trade-offs in an issue first.

## Run the project

Fork the repository, clone your fork and create a branch from `main`. Use Node.js 24 and npm to match CI.

```sh
git switch -c fix/queue-focus
npm ci
npm start
```

Open [the player](http://127.0.0.1:4180), [About](http://127.0.0.1:4180/about.html) or [Developers](http://127.0.0.1:4180/developers.html). Press Play for **Night Signal**. No API keys or personal music files are needed.

The server reads generated files. After editing, run `npm run build` in another terminal and refresh. Restart the server after changes to the server, relay or response headers. Set `PORT` before starting if 4180 is busy.

## Where to work

See the [directory map](README.md#layout). Follow the surrounding JavaScript style. Keep fixes focused and avoid unrelated formatting changes.

- **Visualizers** share a renderer across the player, exports and widget. Append new names to `src/visualizer/styles.js`. Existing array positions are live protocol IDs. Check silence, a bass hit and reduced motion. Avoid allocating large buffers on every frame.
- **Player and Studio** controls should work by keyboard and touch. Check a narrow phone viewport, landscape and fullscreen. Keep controls reachable with a long track title.
- **Lyrics and export** changes should keep the preview and saved frames in sync. Try a short clip, play the downloaded file and check the first and last frames, audio and timing. Use invented text for lyric fixtures.
- **Widgets and live sharing** need stable imports and packet formats. Test mounting and cleanup. Keep local audio, lyrics and private file information out of live packets and preset links.
- **Network and privacy** changes should document any data leaving the browser. Keep scripts and styles in local files and test the relevant CSP directives.

## Before opening a pull request

```sh
npm test
npm run build
npm pack ./package --dry-run
```

Run a focused test during development with a command such as `node --test test/live.test.js`. Add regression coverage for changed behaviour. For visual changes include a short recording or before-and-after images, with the browser and viewport. Identify anything you could only test in emulation.

Keep generated output, local handoffs, credentials, room links and personal media out of commits. Check `git diff --cached`. Only contribute material you can share under the [project licence](LICENSE). Identify the source and terms of any new third-party material in [the notices](THIRD_PARTY_NOTICES.md).

Open a pull request against `main`. Explain the user-visible change, how to reproduce it and what you tested. Leave version bumps and publishing to the release maintainer.
