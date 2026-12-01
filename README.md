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

## Before publishing (TODOs in the code)

1. Résumé: `cp ~/Desktop/Resume/current/Resume_AdamWelsh.pdf assets/Resume_AdamWelsh.pdf`
2. Confirm with your PI before the LNIS (Chiplet FPGA Programmer) section goes public. To hold it back, add `hidden` to `<section id="chiplet">` and to the "Programmer" block in the hero die.
3. Once there is a URL: add `og:url` and `<link rel="canonical">`, and make `og:image` absolute.
4. Headshot (optional, none is used now).
5. TA course names and semesters (only the ECE Junior Seminar is named).
6. OrbitalDebris public repo link, once confirmed.

## Files

- `index.html`: all content
- `css/styles.css`: both themes ("Dark field", "Yellow room")
- `js/tap-model.js`: IEEE 1149.1 TAP + 49-bit chain model, shared with the tests
- `js/main.js`: theme, nav, die explode, sky canvas, TAP demo
- `DESIGN.md`: design rationale
- `fonts/`: Fraunces, Instrument Sans, Martian Mono (SIL OFL)
