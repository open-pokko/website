# Open-Pokko website

The website of [Open-Pokko](https://github.com/open-pokko/open-pokko): a little crew of AI agents, on your own server.

**Live:** https://open-pokko.github.io/website/

A static site built with [Astro](https://astro.build) and TypeScript. The pages are complete in plain HTML; everything else comes on top, once it is on screen: the crew in 3D (three.js), the real app, the mini-apps.

The idea behind the home page: a dark room, one light, and the crew around it. The light in the 3D scene is the light of the page: big titles are lit by it, and in "A day with your crew" it becomes the sun, from nine in the morning to three at night.

## Develop

Node 22.23 or later.

```bash
npm ci
npm run dev      # http://localhost:4321/website/, reloads as you type
npm run check    # types
npm run build    # into dist/
npm run show     # serves dist/ the way it is online, mini-apps included
```

| Where | What |
| --- | --- |
| `site.config.mjs` | The address of the site. **The only place it is written**: to move to a domain, change that line. |
| `src/pages/index.astro` | The home page. Its lists (features, questions, logos, mini-apps, family) are in `src/data/`. |
| `src/pages/docs/`, `src/pages/changelog.astro` | The guides and the changelog, made at build time ([see below](#guides-and-changelog)). |
| `src/scripts/crew/` | The 3D crew: `body.ts` inflates the app's own silhouettes, `skin.ts` is their skin and face, `pok.ts` how one moves, `scenes.ts` who stands where, `room.ts` and `floor.ts` the studio around them, `stage.ts` light and camera. |
| `src/scripts/light.ts` | The light of the page. It is the spark of the 3D scene when there is one on screen, else it follows the pointer, or the scroll. Edges (`.edge`) and big titles (`.lit`) light up near it. |
| `src/scripts/hours.ts`, `day.ts` | A day: where the sun is at each hour, the colour of the sky, and the clock that turns as you scroll. |
| `src/scripts/glass.ts` | The liquid glass (real refraction in Chromium, frosted elsewhere). |
| `public/demo.html`, `public/demo/` | The app itself, bundled by `cards/`. Generated: do not edit. |

### Where the 3D can't run

Without WebGL, without JavaScript, or when someone asks for less motion, pictures of the same scenes take its place. After a change to the crew or to the demo, take them again (needs Chrome and a graphics card):

```bash
npm run posters              # all of them, and the social image
npm run posters hero og      # only these
npm run posters outlines     # after a change to the shapes in src/data/poks.ts
```

## Guides and changelog

The guides are the Markdown files of open-pokko's own `docs` folder, in English and in French. Nothing is copied here: the build reads them in `../open-pokko/docs`, or in the folder given by `POKKO_DOCS`, and stops if it finds none. To change a guide, change it there. A new one shows up by itself; `src/lib/guides.ts` says in which group.

The changelog is made of the releases of `open-pokko` and `nest`, read on GitHub at each build. When GitHub doesn't answer, and with `npm run dev`, it comes from the copy in `src/data/releases.json`, which `node scripts/content.mjs` refreshes.

Both are as fresh as the last build. After a change there, use **Run workflow** on the Pages workflow.

## Refresh the demo

What you see of the app is the app itself, running in the page with made-up data:

- `demo.html`, in the frame at the top, is the whole app. `cards/server.ts` answers in place of its server, in memory: nothing leaves the page.
- The chat cards, the feature cards, the tiles and the Pok maker are its own React components (`cards/entry.tsx`). They tell the 3D crew what happens with two events, `pokko:hatch` and `pokko:answer`.
- The mini-apps come straight from [the catalogue](https://github.com/open-pokko/mini-apps), published next to this site, and open in its cage with the made-up data of `src/data/app-data.ts`. The cage only answers a page of its own origin: with `npm run dev`, that part shows a link instead.

The first two are bundled into `public/demo/`. To refresh them after a change in the app, clone `open-pokko` next to this repository, run `npm install` in its `web` folder, then:

```bash
cd cards && npm ci && npm run build
cd .. && npm run posters app
```

If the demo stays blank, the app now expects something `cards/server.ts` doesn't give yet: its `fresh()` is the state the app starts from.

## Publishing

`.github/workflows/pages.yml` builds every push to `main`, with the guides of open-pokko's `main`, and publishes it. In **Settings → Pages**, the source must be **GitHub Actions**.

## Credits

The Pok shapes, eyes and mouths (`src/data/poks.ts`) come from Open-Pokko's own avatar code (`web/lib/avatar.ts`). Geist and Geist Mono are by Vercel, under the SIL Open Font License (`public/assets/fonts/OFL.txt`). [three.js](https://threejs.org) and Astro are under the MIT license.

Service logos as in the app (paths from gilbarbara/logos and Simple Icons, CC0); each belongs to its owner. The few interface icons are from [Lucide](https://lucide.dev) (ISC license).

## License

[MITNC-1.0](LICENSE): MIT-style terms for everyone except Anthropic, PBC. It is source-available, not an OSI-approved open source license. Third-party code keeps its own license, and versions published before this change stay under MIT.
