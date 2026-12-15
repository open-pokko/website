# Open-Pokko website

The website of [Open-Pokko](https://github.com/open-pokko/open-pokko): a little crew of AI agents, on your own server.

**Live:** https://open-pokko.github.io/website/

Plain HTML, CSS and a little JavaScript: no build step. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

The demo scenes, the hatchery and the terminal are animated in `main.js`. GitHub Pages publishes `main` as is.

The Pok avatars (`poks.js`) are drawn with Open-Pokko's own avatar code (`web/lib/avatar.ts`). Geist and Geist Mono are by Vercel, under the SIL Open Font License (`assets/fonts/OFL.txt`).

Service logos from [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT), as in the app; each belongs to its owner.

## License

[MIT](LICENSE)
