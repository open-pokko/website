# Open-Pokko website

The website of [Open-Pokko](https://github.com/open-pokko/open-pokko): a little crew of AI agents, on your own server.

**Live:** https://open-pokko.github.io/website/

Plain HTML, CSS and a little JavaScript: no build step for the page itself. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

What you see of the app is the app itself, running in the page with made-up data:

- `demo.html`, in the frame at the top, is the whole app. `cards/server.ts` answers in place of its server, in memory: nothing leaves the page.
- The chat cards, the team tiles and the Pok maker are its own React components (`cards/entry.tsx`).

- The mini-apps come straight from [the catalogue](https://github.com/open-pokko/mini-apps), published next to this site, and open in its cage with the made-up data of `apps.js`. The cage only answers a page at its own address: from a local folder, that part shows a link instead.

The first two are bundled into `demo/`. To refresh them after a change in the app, clone `open-pokko` next to this repository, run `npm install` in its `web` folder, then:

```bash
cd cards && npm install && npm run build
```

GitHub Pages publishes `main` as is.

The Pok shapes, eyes and mouths (`poks.js`) come from Open-Pokko's own avatar code (`web/lib/avatar.ts`). Geist and Geist Mono are by Vercel, under the SIL Open Font License (`assets/fonts/OFL.txt`).

Service logos as in the app (paths from gilbarbara/logos and Simple Icons, CC0); each belongs to its owner.

## License

[MIT](LICENSE)
