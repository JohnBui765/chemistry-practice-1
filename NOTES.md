# Elements — notes

Current release: **elements-v1** (`VERSION` in `sw.js` and `js/engine/core.js`; cache `chemistry-practice-1-elements-v1`).
Planned next: zone 4 (subshells and the filling order), zones 5–6 (ionic and covalent bonding, dot-and-cross), Rebuild on the table;
then formulae, equations and the mole with a formula reader.

## elements-v1: the table, the atom and zones 1–3
Why: the owner wants a chemistry app in the spirit of Map Learning (look) and Drill (scaffolding), starting with the periodic table
and a planetary model of every element.
**Acceptance list**
- [x] Table: 118 cells in the 18-column layout, La and Ac in group 3, the f rows below. "First 20" view. Pinch, drag, wheel, + − ⤢.
      A cell too small to hit zooms the table in first. Family chips dim the rest.
- [x] Element card: symbol tile, British name with IPA, read aloud with the best English voice on the device, older Vietnamese name,
      a line on where you meet it, configuration, 12 facts, and honest notes (2, 8, 8 stops at calcium; Cr and Cu; palladium;
      lawrencium disputed; 104–118 predicted; radioactive masses; "a picture, not a photo").
- [x] Atom: nucleus in proportion (up to 30 nucleons drawn), one ring per shell from the real configuration, electrons turning
      (still with Reduce Motion), outer electrons in blue. Build adds electrons by energy order (4s before 3d). − e⁻ / + e⁻ make ions,
      losing from the outermost shell first (Fe²⁺ is 2, 8, 14); the caption names the noble gas with the same shells.
      Subshells: configuration and orbital boxes filled by Hund's rule.
- [x] Learn: 3 zones, 9 lessons, 20 questions each in four stages (3 key move, 3 fill the step, 7 whole, 7 speed round with a time
      target), 18 right = learned; a 12-question zone check per zone (11 to pass). A wrong answer shows the right one and why.
- [x] Practice: Find it, Name it (English, other spellings, or the Vietnamese name; the symbol alone is not a name), Neighbours, Sprint
      (60 s), for First 20 / Main groups / All 118, with bests. Daily review: missed and due element names and learned lessons,
      on Drill's boxes 0, 1, 3, 7, 21 days.
- [x] Worksheets: per lesson, 16 questions (stages 2–4) with pictures, an answer key on its own page, a seed in the footer;
      a blank table and a "first 20 to fill in" table (landscape A4).
- [x] Progress: lessons learned, elements known, streak, the table shaded by how well each name is known, recent runs, backup and restore.
- [x] Saved data in IndexedDB `chemistry-practice-1` (keys `chem.*`), noted in localStorage until written, `navigator.storage.persist()`,
      localStorage fallback.
- [x] Offline: every file in `SHELL`; cache prefix `chemistry-practice-1-`; deletes only its own old caches; a new version waits for Update.
      Manifest id `/CHEMISTRY-PRACTICE-1/`.
- [x] Tests: `node tests/engine.test.mjs` (27,907 checks: data, names, ions, 50 seeded runs of every lesson, SHELL, versions, manifest)
      and `node tests/run.mjs` (59 browser checks at 375, 390, 1280 and 320 px: table, card, atom, Build, ions, lessons saved in
      IndexedDB, games, review, worksheets, offline, update with another app's cache kept).

### Data decisions
- Source: PubChem Periodic Table CSV, kept as `src/pubchem-periodictable.csv`. Masses as PubChem gives them.
- Lawrencium shown as [Rn] 5f¹⁴ 7s² 7p¹ (measurements, 2015) where PubChem has 6d¹; marked disputed.
- Neutrons on the atom: the most common isotope for elements found in nature (`ISOTOPE` in the build script), else the isotope
  PubChem gives the mass of (longest-lived).
- Families as PubChem groups them (hydrogen with the non-metals, polonium with the metalloids).
- IPA, older Vietnamese names and "where you meet it" lines were written for the app. Still to be checked by a person:
  IPA of lutetium, berkelium, darmstadtium, roentgenium, oganesson; the Vietnamese names of 20 rare elements
  (`ipaUnsure` / `viUnsure` in `src/names.json`; the card says so on those).

### The update test
`tests/run.mjs URL COPY_URL COPY_FOLDER` serves a second copy of the app (for example `cp -r . /tmp/copy` and
`python3 -m http.server 8001` in /tmp/copy), changes the copy's `sw.js` version, checks the update bar, Update, the old cache
deleted and another app's cache kept, then puts the copy's `sw.js` back.
