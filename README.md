# adamwelsh portfolio

Static site. No build step, no dependencies. Plain HTML, CSS and JavaScript, self-hosted fonts.

## Run locally

Fonts don't load from `file://`, so serve the folder:

```sh
cd portfolio
python3 -m http.server 8000
# open http://localhost:8000
```

## Test the TAP model

```sh
node tests/tap.test.js
```

## Deploy

- **GitHub Pages:** push this folder to a repo, then Settings → Pages → deploy from branch, root.
- **Vercel:** import the repo. Framework preset "Other", no build command, output directory `.`.

## Notes

1. Résumé: `assets/Resume_AdamWelsh.pdf`. Copy the new one over it (keep the name) whenever it changes.
2. After editing CSS or JS, bump the `?v=` number on its link in `index.html` so browsers drop the cached copy.
3. Confirm with your PI before the LNIS (ASIC Hardware for a Custom FPGA Chiplet) section goes public. To hold it back, add `hidden` to `<section id="chiplet">` and to the "FPGA chiplet" block in the hero die.
4. Headshot (optional, none is used now).

## Files

- `index.html`: all content
- `css/styles.css`: both themes ("Dark field", "Yellow room")
- `js/tap-model.js`: IEEE 1149.1 TAP + 49-bit chain model, shared with the tests
- `js/main.js`: theme, nav, die explode, sky canvas, TAP demo
- `DESIGN.md`: design rationale
- `fonts/`: Fraunces, Instrument Sans, Martian Mono (SIL OFL)
