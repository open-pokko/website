# Open-Pokko website

The website of [Open-Pokko](https://github.com/open-pokko/open-pokko): a little crew of AI agents, on your own server.

**Live:** https://open-pokko.github.io/website/

Plain HTML, CSS and a little JavaScript: no build step. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

English is in the page; French lives in `main.js`. GitHub Pages publishes `main` as is.

The Pok avatars in `assets/pok/` are drawn with Open-Pokko's own avatar code (`web/lib/avatar.ts`). Geist and Geist Mono are by Vercel, under the SIL Open Font License (`assets/fonts/OFL.txt`).

## License

[MIT](LICENSE)
