# PULSR licences and credits

The [MIT licence](LICENSE) covers PULSR’s original code, including the browser widget and React adapter. It does not cover the PULSR name or logo artwork, the promotional film, its preview or its poster. Please use your own branding for independent distributions.

## Software and fonts

| Component | Where to find the terms |
| --- | --- |
| Track metadata and embedded artwork | The build collects the licence for each package included in the [metadata reader](https://pulsr-visualizer.vercel.app/metadata-notices.txt), including music-metadata and its bundled dependencies. |
| Recording | Mediabunny and its AAC extension use MPL-2.0. The extension includes a WebAssembly build of the FFmpeg AAC encoder. See [encoder notices and rebuild instructions](https://pulsr-visualizer.vercel.app/encoder-notices.txt). |
| Lyrics files | The build includes the YAML parser’s MIT notice in the [lyrics file module](https://pulsr-visualizer.vercel.app/src/lyricsfile.js). |
| Display fonts | The local build copies each bundled Fontsource package’s licence into [font licences](https://pulsr-visualizer.vercel.app/font-licenses.txt). |
| React and live sharing | React is supplied by apps using the optional adapter. The server uses ws. See the upstream [React](https://github.com/facebook/react/blob/main/LICENSE) and [ws](https://github.com/websockets/ws/blob/master/LICENSE) licences. |

For a self-hosted build, distribute the generated notices alongside the corresponding files in `dist/`. The lockfile records the dependency versions used by the project.

## Marks and media

The Developers page uses npm, pnpm, Yarn, Bun, HTML5 and React marks from [Simple Icons](https://simpleicons.org/). The respective owners retain their rights. Their appearance identifies supported tools and does not imply endorsement.

Music, recordings, cover art, lyrics, backgrounds and custom fonts remain subject to their own terms. The code licence does not grant permission to redistribute them. See [media rights](https://pulsr-visualizer.vercel.app/about.html#rights).
