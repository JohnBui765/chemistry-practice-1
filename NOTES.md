# Elements — notes

Current release: **elements-v6** (`VERSION` in `sw.js` and `js/engine/core.js`; cache `chemistry-practice-1-elements-v6`).
Planned next (not yet approved): release 7, the other seven use templates (magnet, light and colour, circuits and chips, radiation at work,
coating and corrosion, gases at work, heavy and hard) for the remaining 48 elements, a "Which element?" game and hands-on review;
then the equation balancer, filling ladder and build a molecule.

## elements-v6: every element at work
Why: the owner asked for the most common use of every element with a moving demonstration
(`chemistry-app-assessment/element-uses-assessment.md`, "Build release 6").
**Acceptance list**
- [x] `data/element-uses.json`: one row for each of the 118 elements with its most common use today, the substance actually used, a share bar
      where a source gives one (scope, year and source named), the next biggest use, its sources, and marks for one source (37), sources
      disagree (10), not ranked (yttrium) and hazards (toxic and radioactive elements; radon shown as a hazard, not a use).
- [x] Every element card opens with a "Most common use" panel; the release 1 line stays under it as "Also" where it named a minor use or a fact.
- [x] Five live templates, 70 elements: factory flow (20, a short process diagram stage by stage), alloy mixer (15, add atoms and push the
      layers), battery (4, use it or charge it), catalyst surface (5, with or without the metal), made not mined (26, how it is made and a
      half-life clock). Reduce Motion steps. Each scene's numbers come from the data file.
- [x] Research-only elements say "None outside research", with what scientists use them for, how much exists and the half-life.
- [x] Learn > Every element at work lists the 70; the table can be coloured by use, with a chip for each template.
- [x] 98 new words in 5 sections (uflow 28, ualloy 20, ubattery 15, ucatalyst 15, umade 20), 580 in all.
- [x] Moving tokens on process arrows start at once (no dot parked in the corner before its animation begins).
- [x] `VERSION` elements-v6; `data/element-uses.json`, `js/ui/elemuses.js` and `js/ui/scenes-r6.js` in `SHELL`.
- [x] Tests: engine 82,957 checks (every row, every share bar at most 100%, every flow and catalyst equation balances, research-only set);
      browser checks for all 118 panels, all 70 scenes opening, each template driven to a state, the table by use, Reduce Motion and 320 px.

## elements-v5: the body in action
Why: the owner asked for real demonstrations in place of still pictures, with a heavy focus on elements in the human body
(`chemistry-app-assessment/body-chemistry-assessment.md`, "Build release 5").
**Acceptance list**
- [x] A scene engine (`js/ui/scenes.js`): SVG scenes with Play, Step and a scrubbing slider; Reduce Motion jumps step by step and stops
      the moving tokens; every scene's numbers come from the engine (`FACTS`, `saturation`, `transferOf`), not the drawing.
- [x] Seven body scenes: haemoglobin with an oxygen slider, its S-shaped curve and carbon monoxide on 0–4 sites; the nerve signal
      (Na⁺ in, K⁺ out, −70 to +30 mV) and the pump (3 Na⁺ out, 2 K⁺ in per ATP); calcium releasing a muscle and the bone formula;
      carbonic anhydrase with and without zinc; iodine positions giving T4, T3 or reverse T3; enamel under acid, with and without fluoride;
      the body by element, by mass or by atoms.
- [x] Zone 5 pictures come alive: electron transfer (Mg → O) and sodium chloride solid, molten or dissolved with a bulb.
- [x] Moving tokens run along the lit arrow on every process diagram (Uses, In the body, Where they meet).
- [x] Zone 9, The chemistry of the body: ions as signals, metals inside proteins, bones, teeth and thyroid. Stage 1 questions are hands-on
      (do it in the scene, then Check); Daily review of a body lesson starts with one of them. Worksheets keep stages 2–4.
- [x] In the body: four new pages (sodium and potassium, calcium, iodine, fluoride), six in all, each with an In action scene; each says
      it explains the chemistry and is not medical advice; no doses, no diet or supplement advice; sources NIH, WHO, CDC, OpenStax.
- [x] 73 new words in 5 sections (bodyzone 25, nakb 12, calcium 12, iodine 12, fluoride 12), 482 in all.
- [x] `VERSION` elements-v5; `js/engine/lessons-r5.js`, `js/ui/scenes.js` and `data/scene-facts.json` in `SHELL`.
- [x] Tests: engine 81,608 checks (27 lessons × 50 seeds, scene goals and solves, FACTS, the Hill curve, hormone names, body pages);
      browser checks for each scene driven to its goal, the three zone 9 runs, Reduce Motion and 320 px.

## elements-v4: formulae, equations, the mole, Where they meet
Why: the owner approved `chemistry-app-assessment/release-4-plan.md` ("Build release 4"): the equations every crossover needs, then pages
where inorganic and organic chemistry cross paths in real life.
**Acceptance list**
- [x] Zone 7, Formulae and equations: counting atoms (brackets and big numbers), balancing (20 equations, each checked by the tests),
      relative formula mass from school Ar values (Cl 35.5).
- [x] Zone 8, The mole: n = m ÷ M and the Avogadro constant; reacting masses through the mole ratio; gas volumes with both standards
      side by side, 24 dm³ at r.t.p. (Cambridge 0620, 3.3) and 24.79 L at 25 °C and 1 bar (GDPT 2018), each question saying which.
- [x] The keypad gains a decimal point (and puts ✓ on its own row) only for questions marked dec; a decimal answer accepts its rounding (tol 0.011).
- [x] Pictures: a formula with its atom tally (and Mr), an equation with its atoms counted on each side, the n–m–M triangle,
      the three steps of a reacting-mass sum, the two molar volumes.
- [x] Where they meet (Learn): light to sugar and back, from air to protein, soap and hard water, the gas cooker. Every stage carries a
      vô cơ, hữu cơ or both tag; extra equations each read aloud; loop arrows run down the margin when both ends are in the outside column.
      Element cards (C, N, O, Na, Mg, Ca) link to them; a card now lists every page on any shelf about its element.
- [x] 99 new words in 6 sections (equations 23, moles 23, photo 13, nitrogen 13, soap 13, cooker 14), 409 in all; Saying aloud adds
      "Formulae, equations and moles".
- [x] `VERSION` elements-v4; `js/engine/lessons-r4.js` and `data/meet.json` in `SHELL`.
- [x] Tests: engine 71,638 checks (24 lessons × 50 seeds, every equation balances, Mr values, both molar volumes, every stage tagged);
      browser 176 checks (new pictures, three new lessons run, the decimal keypad and its rounding, Where they meet, the magnesium card, 320 px).

## elements-v3: subshells, ionic bonding, covalent bonding, In the body
Why: the owner approved the next stage (`chemistry-app-assessment/next-stage-assessment.md`): bonding before the organic and inorganic tracks,
and pages on elements with clear roles in the body, iron and zinc first ("Build release 3").
**Acceptance list**
- [x] Zone 4, Subshells and the filling order: s, p, d and f subshells; the filling order (4s before 3d, the diagonal chart,
      noble-gas core); orbital boxes, Pauli, Hund, unpaired electrons, Cr and Cu exceptions. Configurations come from the data.
- [x] Zone 5, Ions and ionic bonding: charges from the group and Roman numerals; ionic formulae from 12 cations and 11 anions
      (compound ions with brackets; pairs that are not simple ionic solids left out); electron transfer, the lattice and its properties.
- [x] Zone 6, Covalent bonding: shared pairs and bond counts; dot-and-cross molecules (H₂, Cl₂, HCl, O₂, N₂, H₂O, NH₃, CH₄, CO₂);
      simple molecular, giant covalent, giant ionic and giant metallic structures.
- [x] New pictures drawn from the data: orbital boxes, the filling-order chart, dot-and-cross (centre atom dots, others crosses),
      electron transfer in brackets with charges, the sodium chloride lattice.
- [x] Every new prompt names what it asks about, so a worksheet question reads right without its picture.
- [x] In the body (Learn): iron (food → stomach → Fe³⁺ to Fe²⁺ → absorption → transferrin → bone marrow → oxygen → recycling, with
      the loop drawn back) and zinc (carbonic anhydrase carries CO₂ as hydrogencarbonate to the lungs). Each says it explains the
      chemistry and is not medical advice; no doses. Sources: NIH ODS, OpenStax, LibreTexts. Element cards for Fe and Zn link there.
- [x] 97 new words in 5 sections (subshells 21, ionic 24, covalent 24, ironbody 15, zincbody 13); Saying aloud adds "Subshells, ions and bonds".
- [x] `VERSION` elements-v3; `js/engine/lessons-r3.js`, `js/ui/bondpics.js`, `data/body.json` in `SHELL`.
- [x] Tests: engine 57,634 checks (50 seeded runs of all 18 lessons, the body pages say no doses); browser 142 checks (adds the six
      new lesson pictures, three new lessons run and saved, In the body, the iron card, every new lesson at 320 px).

## elements-v2: Words, Saying chemistry aloud and Uses
Why: the owner asked for vocabulary sections learned from Drill, in their own entry format, and for everyday uses of a handful of
elements with IELTS Task 1-style process diagrams ("Build both").
**Acceptance list**
- [x] `data/vocabulary.txt`: 213 entries in 10 sections (atom 28, shells 30, table 43, process 27, water 17, aluminium 19, salt 12,
      iron 13, cement 12, fertiliser 12), the owner's format, numbered from 1 in each section, British IPA, 27 notes, 5 marked [?].
- [x] Learn › Words: sections by group with counts; a section shows the lines exactly as written, a speaker per line, the note on a
      small grey line, Practise these words and Copy the list. Search ignores accents ("dong vi" finds isotope).
- [x] Word practice: 12 choice questions (Vietnamese, definition, English word); each word goes on the spaced boxes (`word:` keys)
      and comes back in Daily review.
- [x] Lesson pages: Words in this lesson. Element card: labels that are words (Melting point, Electronegativity…) open the entry.
- [x] Saying chemistry aloud: 53 items in 7 groups (show, say, IPA, Vietnamese, note, speaker) and ✗/✓ fixes.
- [x] Uses: 6 pages. Diagram drawn in SVG: numbered boxes in a snake, 2 columns on a phone and 4 on a wide screen, an icon per stage,
      inputs (+), outputs (→) and conditions; the Haber page loops back to the reactor. Next step / Back / Show all, or tap a stage;
      the caption marks sequencers and passives. Write about it: task, diagram, word count, 20-minute timer, checklist, model answer
      with marks, Copy; the draft is saved (`chem.drafts`, in backups).
- [x] Element card: Where you meet it on Cl, Al, Na, Fe, Ca, N and I.
- [x] Find it: a wrong tap that pans or zooms the table lines the left edge up with a column, so hydrogen is never cut in half;
      a lit cell that is already fully on screen is not moved.
- [x] `VERSION` elements-v2; the three data files, `js/engine/words.js`, `js/ui/words.js` and `js/ui/uses.js` in `SHELL`.
- [x] Tests: engine 29,257 checks (adds the word lists, Saying aloud and Uses data); browser 100 checks (adds Words, search, the
      section format, practice and review, Saying aloud, Uses diagram and Next step, Write about it, the card buttons, the Find it pan,
      the laptop diagram, every Uses page at 320 px).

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
