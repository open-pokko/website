# Open-Pokko website

The website of [Open-Pokko](https://github.com/open-pokko/open-pokko): a little crew of AI agents, on your own server.

**Live:** https://open-pokko.github.io/website/

Plain HTML, CSS and a little JavaScript: no build step. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

The demo scenes, the Pok maker and the terminal live in `main.js`. The chat cards in `assets/cards` are real captures of the app, with made-up data. GitHub Pages publishes `main` as is.

The Pok shapes, eyes and mouths (`poks.js`) come from Open-Pokko's own avatar code (`web/lib/avatar.ts`). Geist and Geist Mono are by Vercel, under the SIL Open Font License (`assets/fonts/OFL.txt`).

Service logos as in the app (paths from gilbarbara/logos and Simple Icons, CC0); each belongs to its owner.

## License

[MIT](LICENSE)
