# Elements — notes for Claude Code

Elements is a chemistry trainer: a PWA served by GitHub Pages from this repository's root (repo CHEMISTRY-PRACTICE-1).
Plain HTML, CSS and JavaScript modules: the files in the repo are exactly the files the browser loads (no build step).
Its look follows Map Learning (MAP-LEARNING) and its scaffolding follows Drill (Arithmetic-Training-1).

## Files
- `index.html` — the markup of every view, page and sheet; loads `css/app.css` and `js/main.js`
- `css/app.css` — all the styles, with the family colours as `--c-<family>` tokens
- `js/main.js` — start-up: opens the saved data, loads the elements, calls every module's `init()` in order, registers the service worker, shows the update bar
- `js/engine/` — no DOM: `core.js` (version, seeded random numbers, `Store`, state `S`, backup), `elements.js` (the data and what is worked out from it: shells, ions, names),
  `lessons.js` (zones, lessons, question makers; zones 4–6 are in `lessons-r3.js`, zones 7–8 with the formula parser, equations and molar volumes in `lessons-r4.js`, zone 9 the body with its FACTS and scene goals in `lessons-r5.js`), `srs.js` (spaced boxes), `words.js` (parses `data/vocabulary.txt`, search, word questions)
- `js/ui/` — one module per screen or feature: `ui.js` (`$`, `esc`, tabs, pages), `table.js`, `card.js`, `atom.js` (the planetary atom and the small pictures),
  `run.js` (a run of questions with the keypad), `learn.js`, `practice.js`, `progress.js`, `voice.js`, `worksheets.js` (the PDF writer),
  `words.js` (Words, a section, Saying chemistry aloud; loads the three data files below), `uses.js` (Uses and In the body pages, the process diagram, Write about it), `bondpics.js` (orbital boxes, filling chart, dot-and-cross, transfer, lattice), `elemuses.js` (the Most common use panel, the In action page, the At work shelf; reads `data/element-uses.json`), `scenes-r6.js` (the five use templates, registered into `scenes.js`), `scenes.js` (live scenes: `sceneHTML` writes a placeholder, a MutationObserver mounts it; each scene has `state()` for scene questions and `set()` for tests; Reduce Motion steps instead of moving).
  Simple pages go on a stack in `#pg` with `pushView(title, html, wire)` from `ui.js`; Back pops.
- `data/elements.json` — built by `src/make_elements.py`; never edit it by hand
- `data/vocabulary.txt` — the word lists. `# id · English · Vietnamese` starts a section, `@ lesson` tags the entries after it,
  each entry is one line in the owner's format `N. term (pos) /IPA/: English | Vietnamese` (numbers from 1 in each section, `sth` in phrases,
  British IPA), `> note` under an entry, ` [?]` at the end = still to check. Lines are shown exactly as written. The engine test parses it.
- `data/meet.json` (Where they meet: a Uses page plus `sides`, `equations`, and `side` vo/huu/both on every stage), `data/element-uses.json` (one row per element: use, form, share, sources, one-source, dispute and hazard marks, template letter A–M, and the template's own data), `data/body.json` (In the body: same shape as a Uses page plus `note` and `scene`; educational only, never doses or advice), `data/say.json` (Saying chemistry aloud) and `data/uses.json` (six Uses pages: observe, uses, equation, diagram stages, Task 1 task, model answer, sources)
- `src/` — the data sources and the build script (kept off the public site by `_config.yml`)
- `fonts/` — Be Vietnam Pro (SIL OFL), as in Map Learning
- `sw.js` — offline cache, cache-first. Cache `chemistry-practice-1-` + `VERSION`. `SHELL` lists every file of the app.
- `manifest.json` — `"id": "/CHEMISTRY-PRACTICE-1/"` (all the owner's PWAs share johnbui765.github.io; never "./" or "/")
- `NOTES.md` — what each release changed, with its acceptance list; `tests/` — checks, not part of the app

## Rules
1. No frameworks, build steps, CDNs, web fonts from other sites, or requests to other sites. ES modules in `js/`; data fetched from the app's own folder only.
2. Never `eval`, `new Function`, or `innerHTML` with outside text (use `esc()`).
3. Keep the look: warm paper cards (`--paper`) on pale fog, hairlines, frosted bars, Be Vietnam Pro, tabular numerals, soft family tints of equal lightness,
   blue only for the tint and outer electrons, green and red only for right and wrong. Light only, `prefers-reduced-motion` respected, 44-px tap targets, works at 320 px.
4. Number answers use the on-screen keypad (a question with `dec: true` adds a decimal point and accepts `tol`). Only Name it, the Words search and Write about it open the phone's keyboard (text must be typed).
5. Shell counts always come from the real configuration in the data. Never fill shells by a 2, 8, 18, 32 rule. Say where the planetary model is a simplification.
6. Change `VERSION` in `sw.js` and `js/engine/core.js` for every release, and list any new file in `SHELL` (the engine test fails otherwise).
   Cache names keep the `chemistry-practice-1-` prefix; the worker deletes only caches with that prefix and looks only in its own cache.
   The IndexedDB database stays `chemistry-practice-1`; saved keys start with `chem.`.
7. Never lose user data: migrate saved keys, never replace them. Restore adds to what is there.
8. UI text in British English. Element names in British spelling (aluminium, caesium, sulfur); other spellings are accepted when typed.
9. All randomness goes through the seeded RNG (`?seed=N`).

## Commands
- Serve: `python3 -m http.server 8000`, then open http://localhost:8000/
- Data and lessons: `node tests/engine.test.mjs`
- Browser: `npm i puppeteer` once (outside the app folder is fine), then `node tests/run.mjs http://localhost:8000/`
- Rebuild the data: `python3 src/make_elements.py`

## Working
- Do only the phase you are asked for. Before finishing: run both tests, tick the acceptance list in `NOTES.md`, bump `VERSION`.
- The owner never wants commits or pushes: deliver a zip and an assessment.
