# Elements

Address: **https://johnbui765.github.io/CHEMISTRY-PRACTICE-1/**

The periodic table with a planetary model of every atom, lessons on the atom, its shells and the table, and games to learn the
elements. Made for the iPhone; it also runs on a laptop.

## What it does

- **Table:** all 118 elements, or the first 20 large. Pinch, drag and zoom; chips light up one family. Tap a cell for its card:
  the name in British IPA, read aloud, the older Vietnamese name, the facts, and the atom.
- **The atom:** the nucleus and one ring per shell, the electrons turning slowly. **Build** adds the electrons one at a time,
  **− e⁻ / + e⁻** make ions (Na⁺ is 2, 8, like neon), **Subshells** shows the configuration and its orbital boxes.
  Shell counts come from the real configuration, and the card says where the planetary picture stops being true.
- **Learn:** nine zones (inside the atom, electron shells, the periodic table, subshells, ionic bonding, covalent bonding, formulae and equations, the mole, the chemistry of the body), 27 lessons, each with an idea, a picture and
  20 questions in four stages (key move, fill the step, whole question, speed round), and a zone check. A4 worksheets with answers.
- **Every element at work:** each element card shows its most common use today, with the share and the source, and marks where only
  one source says so or sources disagree. 70 elements have a live scene: a factory flow, an alloy mixer, a battery, a catalyst, or how a
  research-only element is made and how fast it decays. The table can be coloured by use.
- **Words:** 580 chemistry words in 31 sections, each line as *1. atom (n) /ˈætəm/: … | nguyên tử*, with a speaker, notes, search in
  English or Vietnamese (accents optional), Copy the list, and practice that comes back in Daily review. **Saying chemistry aloud**
  shows how symbols, formulae, ions and equations are read.
- **Uses:** six pages (tap water, aluminium cans, sea salt, steel, cement, fertiliser), each with what you can see at home, the
  equation read aloud, a process diagram like IELTS Writing Task 1 (Next step lights each stage with its passive sentence), and
  **Write about it**: a 20-minute Task 1 answer with a word count, a checklist and a model answer.
- **In the body:** six pages (iron, zinc, sodium and potassium, calcium, iodine, fluoride), each with a live scene to try (haemoglobin and
  carbon monoxide, the nerve signal and its pump, a muscle contracting, the zinc enzyme, building thyroxine, enamel under acid) and a
  process diagram, plus the body by element (by mass or by number of atoms). These pages explain
  the chemistry; they are not medical advice.
- **Where they meet:** four everyday processes where inorganic and organic chemistry cross: photosynthesis and respiration, nitrogen from
  air to protein, soap and hard water, and the gas cooker. Each stage is tagged vô cơ or hữu cơ.
- **Practice:** Find it, Name it, Neighbours and Sprint on the table, for the first 20, the main groups or all 118, and Daily review.
- **Progress:** lessons learned, the elements you know, recent results, and a backup file.

## Put it on your iPhone

1. Open the address in **Safari**, tap **Share**, then **Add to Home Screen**.
2. Open it from the Home Screen once while you are online. After that it works without internet.

Progress is saved on the device only. Progress › **Save a backup** makes a file; **Restore** reads it back.

## Publishing a new version

1. Raise `VERSION` in `sw.js` and in `js/engine/core.js`, run the tests (see `NOTES.md`), and add the release to `NOTES.md`.
2. Commit with GitHub Desktop. Installed copies then show "A new version of Elements is ready".

GitHub Pages must be switched on once: **Settings › Pages › Deploy from a branch › main › / (root)**.

## Data

Element facts: the [PubChem Periodic Table](https://pubchem.ncbi.nlm.nih.gov/periodic-table/), US National Library of Medicine
(`src/pubchem-periodictable.csv`). `src/make_elements.py` builds `data/elements.json` from it and from `src/names.json`
(British names, IPA, older Vietnamese names, a line on where you meet each element), and checks that every shell count adds up.

## Licence

© 2026 JohnBui765. All rights reserved. This is not open-source software; see [LICENSE](LICENSE).
