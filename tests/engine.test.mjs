/* Checks of the data and the lessons, without a browser: node tests/engine.test.mjs */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { withSeed } from '../js/engine/core.js';
import { BY, EL, buildOrder, ionShells, matchName, neighbours, nobleLike, setElements, subshells } from '../js/engine/elements.js';
import { LESSON, LESSONS, ZONES, checkQuestions, lessonQuestions, reviewQuestions } from '../js/engine/lessons.js';
import { AR, EQUATIONS, MOLAR, atomsOf, mr, sideAtoms } from '../js/engine/lessons-r4.js';
import { BODY_MASS, FACTS, bodyAtoms, hormoneName, meets, o2Sites, saturation } from '../js/engine/lessons-r5.js';
import { ENTRY, SECTIONS, fold, lessonWords, searchWords, sectionQuestions, setWords, wordFor } from '../js/engine/words.js';

const here = dirname(fileURLToPath(import.meta.url));
setElements(JSON.parse(readFileSync(join(here, '..', 'data', 'elements.json'), 'utf8')));
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('FAIL', msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), msg + ': ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b));

/* ---------- the data ---------- */
eq(EL.length, 118, 'element count');
EL.forEach(e => {
  ok(e.sh.reduce((s, x) => s + x, 0) === e.z, e.s + ' shells add up to Z');
  ok(subshells(e).reduce((s, x) => s + x[2], 0) === e.z, e.s + ' subshells add up to Z');
  ok(buildOrder(e).length === e.z, e.s + ' build order has Z electrons');
  ok(e.A >= e.z, e.s + ' mass number at least Z');
  ok(/^\/.+\/$/.test(e.ipa), e.s + ' IPA in slashes');
  ok(e.n && e.vi && e.use, e.s + ' has names and a use line');
  ok(e.sh.length <= 7 && e.sh.every(x => x >= 0), e.s + ' shells look sane');
});
const cells = new Set(EL.map(e => e.x + ',' + e.y));
eq(cells.size, 118, 'one cell per element');
eq(BY(26).sh, [2, 8, 14, 2], 'iron 2, 8, 14, 2');
eq(BY(24).sh, [2, 8, 13, 1], 'chromium exception');
eq(BY(29).sh, [2, 8, 18, 1], 'copper exception');
eq(BY(20).sh, [2, 8, 8, 2], 'calcium 2, 8, 8, 2');
eq(BY(19).sh, [2, 8, 8, 1], 'potassium 2, 8, 8, 1');
eq([BY(11).g, BY(11).p, BY(11).gr], [1, 3, 'IA'], 'sodium group and period');
eq([BY(17).g, BY(17).gr], [17, 'VIIA'], 'chlorine group');
eq([BY(57).x, BY(57).y, BY(58).y, BY(90).y], [3, 6, 9, 10], 'La in group 3, f rows below');
eq([BY(72).g, BY(104).g, BY(118).g], [4, 4, 18], 'groups after the f-block');
eq(BY(29).A, 63, 'copper-63 is the common isotope');
eq(BY(35).A, 79, 'bromine-79');
eq(BY(17).A, 35, 'chlorine-35');
ok(BY(118).pred && BY(103).dis, 'superheavy predicted, lawrencium disputed');
/* names */
eq(matchName('aluminum').z, 13, 'American spelling accepted');
eq(matchName('Aluminium').z, 13, 'British spelling');
eq(matchName('natri').z, 11, 'Vietnamese name');
eq(matchName('Sắt').z, 26, 'Vietnamese with tones');
eq(matchName('caesium').z, 55, 'caesium');
eq(matchName('cesium').z, 55, 'cesium');
eq(matchName('sulphur').z, 16, 'sulphur');
ok(matchName('banana') === null, 'nonsense is not an element');
eq(BY(13).n, 'Aluminium', 'British name shown');
/* ions and neighbours */
eq(ionShells(BY(11), 1), [2, 8], 'Na+');
eq(nobleLike(ionShells(BY(11), 1)).s, 'Ne', 'Na+ like neon');
eq(ionShells(BY(17), -1), [2, 8, 8], 'Cl-');
eq(nobleLike(ionShells(BY(8), -2)).s, 'Ne', 'O2- like neon');
eq(ionShells(BY(26), 2), [2, 8, 14], 'Fe2+ loses 4s first');
eq(neighbours(BY(11)).map(e => e.z).sort((a, b) => a - b), [3, 12, 19], 'sodium neighbours');
eq(neighbours(BY(2)).map(e => e.z).sort((a, b) => a - b), [10], 'helium neighbours');

/* ---------- the lessons: 50 seeded runs of each, every question answerable ---------- */
eq(LESSONS.length, 27, 'twenty-seven lessons');
eq(ZONES.map(z => z.lessons.length), [3, 3, 3, 3, 3, 3, 3, 3, 3], 'three per zone');
eq(ZONES.map(z => z.id), ['atom', 'shells', 'table', 'subshells', 'ionic', 'covalent', 'equations', 'moles', 'body'], 'nine zones in order');
const SCENE_NAMES = ['transfer', 'lattice3', 'hb', 'nerve', 'muscle', 'zinc', 'iodine', 'enamel', 'bodyels'];
let sceneQs = 0;
for (let seed = 1; seed <= 50; seed++) {
  withSeed(seed, () => {
    LESSONS.forEach(l => {
      const qs = lessonQuestions(l.id);
      ok(qs.length === 20, l.id + ' has 20 questions');
      qs.forEach((q, i) => {
        const tag = `${l.id} seed ${seed} q${i + 1} "${q.prompt}"`;
        ok(typeof q.prompt === 'string' && q.prompt.length > 5 && !/undefined|\bNaN\b|null/.test(q.prompt), tag + ' prompt');
        if (q.kind === 'scene') {
          sceneQs++;
          ok(SCENE_NAMES.includes(q.scene) && Array.isArray(q.goal) && q.goal.length && q.goal.every(g => g.key && ('eq' in g || 'min' in g || 'max' in g)), tag + ' scene goal');
          ok(q.solve && typeof q.solve === 'object' && typeof q.answer === 'string' && q.answer.length > 3 && !/undefined|NaN/.test(q.answer), tag + ' scene answer and solve');
        } else if (q.kind === 'num') ok((q.dec ? Number.isFinite(q.answer) && String(q.answer).length <= 7 : Number.isInteger(q.answer)) && q.answer >= 0 && q.answer < 10000, tag + ' number answer ' + q.answer);
        else {
          ok(Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.includes(q.answer), tag + ' choices hold the answer');
          ok(new Set(q.choices).size === q.choices.length, tag + ' choices are different');
          ok(q.choices.every(c => typeof c === 'string' && c && !/undefined|\bNaN\b/.test(c)), tag + ' choices are text');
        }
      });
    });
    ZONES.forEach(z => { const qs = checkQuestions(z.id); ok(qs.length === 12, z.id + ' check has 12'); });
  });
}
withSeed(3, () => ['signals', 'proteins', 'bones'].forEach(id => { const r = reviewQuestions(id, 2); ok(r[0].kind === 'scene' && r[1].kind !== 'scene', id + ' Daily review starts hands-on'); }));
ok(sceneQs > 0, 'hands-on scene questions appear (' + sceneQs + ')');
/* ---------- the body (elements-v5): facts the scenes use ---------- */
eq([FACTS.rest, FACTS.peak, FACTS.pumpNa, FACTS.pumpK, FACTS.hbSites], [-70, 30, 3, 2, 4], 'nerve and haemoglobin facts');
ok(saturation(FACTS.po2Lungs) > 0.95 && Math.abs(saturation(FACTS.p50) - 0.5) < 0.01 && saturation(FACTS.po2Tissue) > 0.6 && saturation(FACTS.po2Tissue) < 0.8, 'S-shaped curve: 50% at p50, lungs nearly full');
eq([o2Sites(100, 0), o2Sites(100, 1), o2Sites(0, 0)], [4, 3, 0], 'oxygen sites with and without CO');
eq([hormoneName([1, 1, 1, 1]), hormoneName([1, 1, 1, 0]), hormoneName([1, 0, 1, 1]), hormoneName([0, 0, 0, 0])], ['T4', 'T3', 'reverse T3', 'no iodine'], 'thyroid hormone names');
eq(atomsOf(FACTS.hydroxyapatite), { Ca: 10, P: 6, O: 26, H: 2 }, 'hydroxyapatite atoms');
ok(Object.values(BODY_MASS).reduce((a, b) => a + b, 0) > 98, 'six elements make about 99% of body mass');
const ba = bodyAtoms(); ok(Object.entries(ba).sort((a, b) => b[1] - a[1])[0][0] === 'H' && Math.abs(Object.values(ba).reduce((a, b) => a + b, 0) - 100) < 0.5, 'by atoms, hydrogen first');
ok(meets([{ key: 'o2', eq: 4 }, { key: 'p', min: 95 }], { o2: 4, p: 100 }) && !meets([{ key: 'o2', eq: 4 }], { o2: 3 }) && !meets([{ key: 'x', eq: 1 }], null), 'meets checks goals');
/* ---------- the word lists (elements-v2): the owner's format, numbered from 1 in each section ---------- */
const vocab = readFileSync(join(here, '..', 'data', 'vocabulary.txt'), 'utf8');
const wr = setWords(vocab);
eq(wr.problems, [], 'every vocabulary line parses');
eq(SECTIONS.map(s => s.words.length).reduce((a, b) => a + b, 0), 580, 'word count');
eq(SECTIONS.map(s => s.id), ['atom', 'shells', 'table', 'process', 'water', 'aluminium', 'salt', 'iron', 'cement', 'fertiliser', 'subshells', 'ionic', 'covalent', 'ironbody', 'zincbody', 'equations', 'moles', 'photo', 'nitrogen', 'soap', 'cooker', 'bodyzone', 'nakb', 'calcium', 'iodine', 'fluoride', 'uflow', 'ualloy', 'ubattery', 'ucatalyst', 'umade'], 'sections in order');
SECTIONS.forEach(s => {
  ok(s.name && s.vi, s.id + ' has English and Vietnamese names');
  s.words.forEach((w, i) => {
    ok(w.n === i + 1, w.key + ' numbered in order');
    ok(ENTRY.test(w.line) && w.line.startsWith(w.n + '. '), w.key + ' line in the owner format');
    ok(/^\/[^/]+\/$/.test(w.ipa) && w.def && w.vi, w.key + ' has IPA, English and Vietnamese');
    ok(!/\bsomething\b/.test(w.term), w.key + ' writes sth in phrases');
    if (w.lesson) ok(!!LESSON[w.lesson], w.key + ' lesson ' + w.lesson + ' exists');
  });
});
LESSONS.forEach(l => ok(lessonWords(l.id).length >= 3, l.id + ' has words in this lesson'));
ok(searchWords('dong vi').some(w => w.term === 'isotope'), 'search without accents finds isotope');
ok(searchWords('nucl')[0].term.startsWith('nucl'), 'search puts terms that start with it first');
eq(fold('Đồng vị'), 'dong vi', 'accents folded');
ok(!!wordFor('Electronegativity') && !!wordFor('Melting point'), 'card labels match words');
withSeed(7, () => SECTIONS.forEach(s => {
  const qs = sectionQuestions(s.id, 12);
  ok(qs.length === Math.min(12, s.words.length), s.id + ' practice length');
  qs.forEach(q => { ok(q.choices.includes(q.answer) && new Set(q.choices).size === q.choices.length && q.choices.length >= 3, s.id + ' practice choices ' + q.prompt); ok(/^word:/.test(q.srs), 'word srs key'); });
}));
/* ---------- Saying chemistry aloud and the Uses pages ---------- */
const say = JSON.parse(readFileSync(join(here, '..', 'data', 'say.json'), 'utf8'));
ok(say.groups.length >= 6, 'say groups');
say.groups.forEach(g => { ok(g.name && g.items.length, g.id + ' has items'); g.items.forEach(it => ok(it.show && it.say && /^\/.+\/$/.test(it.ipa) && it.vi, g.id + ' item ' + it.show)); (g.fixes || []).forEach(f => ok(f.length >= 2 && f[0] && f[1], g.id + ' fix')); });
const uses = JSON.parse(readFileSync(join(here, '..', 'data', 'uses.json'), 'utf8'));
eq(uses.pages.map(p => p.id), ['water', 'aluminium', 'salt', 'iron', 'cement', 'fertiliser'], 'uses pages');
uses.pages.forEach(p => {
  ok(p.els.every(z => BY(z)) && p.title && p.hook && p.observe.length && p.uses.length && p.equation.text && p.equation.say, p.id + ' page fields');
  ok(p.diagram.stages.length >= 6 && p.diagram.stages.every(s => s.label && s.icon && s.caption), p.id + ' diagram stages');
  const words = p.model.trim().split(/\s+/).length;
  ok(words >= 150 && words <= 200, p.id + ' model answer ' + words + ' words');
  ok(!!SECTIONS.find(s => s.id === p.vocab), p.id + ' has a word section');
  ok(p.sources.length >= 1 && p.sources.every(s => /^https:\/\//.test(s.url)), p.id + ' sources');
});
/* ---------- In the body (elements-v3): iron and zinc, educational, never advice ---------- */
const body = JSON.parse(readFileSync(join(here, '..', 'data', 'body.json'), 'utf8'));
eq(body.pages.map(p => p.id), ['ironbody', 'zincbody', 'nakb', 'calcium', 'iodine', 'fluoride'], 'body pages');
body.pages.forEach(p => ok(SCENE_NAMES.includes(p.scene), p.id + ' has a live scene'));
body.pages.forEach(p => {
  ok(/not medical advice/i.test(p.note), p.id + ' says it is not medical advice');
  const all = JSON.stringify(p);
  ok(!/\b\d+(\.\d+)?\s?(mg|µg|mcg|milligram|microgram)s?\b/i.test(all) && !/\b(take|should take|supplement dose|daily dose)\b/i.test(all.replace(/taken|takes/gi, '')), p.id + ' gives no doses or advice');
  ok(p.diagram.stages.length >= 6 && p.diagram.stages.every(s => s.label && s.icon && s.caption), p.id + ' diagram');
  p.diagram.stages.forEach(s => { if (s.back != null) ok(s.back >= 0 && s.back < p.diagram.stages.length, p.id + ' loop back'); });
  const w = p.model.trim().split(/\s+/).length; ok(w >= 150 && w <= 200, p.id + ' model ' + w + ' words');
  ok(!!SECTIONS.find(s => s.id === p.vocab), p.id + ' word section');
  ok(p.sources.length >= 2 && p.sources.every(s => /^https:\/\//.test(s.url)), p.id + ' sources');
});
/* ---------- formulae, equations and moles (elements-v4) ---------- */
EQUATIONS.forEach((e, i) => eq(sideAtoms(e[0]), Object.fromEntries(Object.keys(sideAtoms(e[0])).map(k => [k, sideAtoms(e[1])[k]])), 'equation ' + i + ' balances'));
EQUATIONS.forEach((e, i) => eq(Object.keys(sideAtoms(e[0])).sort(), Object.keys(sideAtoms(e[1])).sort(), 'equation ' + i + ' same elements'));
eq(atomsOf('Ca(OH)₂'), { Ca: 1, O: 2, H: 2 }, 'Ca(OH)₂ atoms');
eq(atomsOf('(NH₄)₂SO₄'), { N: 2, H: 8, S: 1, O: 4 }, '(NH₄)₂SO₄ atoms');
eq([mr('H₂O'), mr('CO₂'), mr('Ca(OH)₂'), mr('CaCO₃'), mr('NaCl'), mr('C₆H₁₂O₆'), mr('CO(NH₂)₂')], [18, 44, 74, 100, 58.5, 180, 60], 'Mr values');
eq([MOLAR.cam.v, MOLAR.vn.v], [24, 24.79], 'molar volumes');
ok(Object.keys(AR).length >= 18, 'Ar table');
/* ---------- Where they meet: each stage on one side or where they cross ---------- */
const meet = JSON.parse(readFileSync(join(here, '..', 'data', 'meet.json'), 'utf8'));
eq(meet.pages.map(p => p.id), ['photo', 'nitrogen', 'soap', 'cooker'], 'meet pages');
meet.pages.forEach(p => {
  ok(p.sides && p.diagram.stages.every(s => ['vo', 'huu', 'both'].includes(s.side)), p.id + ' every stage has a side');
  ok(p.diagram.stages.some(s => s.side === 'vo') && p.diagram.stages.some(s => s.side === 'huu'), p.id + ' has both sides');
  ok(p.diagram.stages.every(s => s.label && s.icon && s.caption), p.id + ' stages');
  p.diagram.stages.forEach((s, i) => { if (s.back != null) ok(s.back >= 0 && s.back < i, p.id + ' loop back'); });
  const w = p.model.trim().split(/\s+/).length; ok(w >= 150 && w <= 200, p.id + ' model ' + w + ' words');
  ok(!!SECTIONS.find(s => s.id === p.vocab) && p.sources.length >= 2 && p.sources.every(s => /^https:\/\//.test(s.url)), p.id + ' words and sources');
  [p.equation].concat(p.equations || []).forEach(q => ok(q.text && q.say, p.id + ' equation read aloud'));
});
/* ---------- every element at work (elements-v6): the most common use of all 118 ---------- */
const EU = JSON.parse(readFileSync(join(here, '..', 'data', 'element-uses.json'), 'utf8'));
eq(EU.el.map(u => u.z), EL.map(e => e.z), 'a use row for every element, in order');
eq(EU.el.map(u => u.s), EL.map(e => e.s), 'symbols match the table');
const TPL = Object.keys(EU.meta.templates);
const sorted = o => Object.fromEntries(Object.entries(o).sort());
const sideOf = t => sorted(sideAtoms(t.trim().split(/\s\+\s/).map(x => { const m = /^(\d*)\s*(.+)$/.exec(x.trim()); return [m[1] ? +m[1] : 1, m[2].trim()]; })));
eq(TPL.length, 12, 'twelve templates');
eq(EU.meta.live, ['A', 'C', 'D', 'I', 'M'], 'five live templates');
const live = EU.el.filter(u => EU.meta.live.includes(u.t));
eq(live.length, 70, '70 elements in live scenes');
eq(EU.el.filter(u => u.t === 'M').map(u => u.z), [61, 85, 86, 87, 91, 97].concat(Array.from({ length: 20 }, (_, i) => 99 + i)), 'research-only elements');
const ICON = readFileSync(join(here, '..', 'js', 'ui', 'uses.js'), 'utf8');
EU.el.forEach(u => {
  const tag = u.s + ' use';
  ok(TPL.includes(u.t) && typeof u.use === 'string' && u.use.length > 3 && /^[A-Z]/.test(u.use) && !/undefined|null/.test(u.use), tag + ' line');
  ok(['MAIN', 'MINOR', 'NONE'].includes(u.card), tag + ' card mark');
  ok(u.sources.length >= 1 && u.sources.every(s => /^https:\/\//.test(s.url) && s.name), tag + ' sources');
  ok(typeof u.one === 'boolean', tag + ' one-source mark');
  if (u.t === 'M') ok(/^None outside research/.test(u.use) && u.made && u.made.half_life && u.made.half_life.text && u.made.isotope && ['beam', 'reactor', 'decay'].includes(u.made.how), tag + ' research-only, with a half-life');
  else ok(!/^None outside research/.test(u.use), tag + ' a real use');
  if (u.share) {
    const sum = u.share.parts.reduce((a, p) => a + p[1], 0);
    ok(u.share.parts.length >= 1 && sum <= 100 && u.share.parts.every(p => p[0] && p[1] > 0) && u.share.scope && u.share.src, tag + ' share bar adds to at most 100%');
  }
  if (u.t === 'I') ok(u.flow && u.flow.stages.length >= 3 && u.flow.stages.length <= 5 && u.flow.stages.every(s => s.label && s.caption && new RegExp('\\n  ' + s.icon + ': ').test(ICON)), tag + ' flow with 3–5 stages and known icons');
  if (u.t === 'I' && u.flow.equation) { const [l, r] = u.flow.equation.text.split(/→|⇌/); if (!/\(|aq|soil/.test(u.flow.equation.text)) eq(sideOf(l), sideOf(r), tag + ' flow equation balances'); }
  if (u.t === 'A') ok(u.alloy && u.alloy.host && u.alloy.added && u.alloy.alloy_name && u.alloy.product, tag + ' alloy data');
  if (u.t === 'D') ok(u.battery && u.battery.volts > 0 && u.battery.ion && u.battery.anode && u.battery.cathode, tag + ' battery data');
  if (u.t === 'C') { ok(u.catalyst && u.catalyst.reactants.length && u.catalyst.products.length, tag + ' catalyst data'); const [l, r] = u.catalyst.reaction.split('→'); eq(sideOf(l), sideOf(r), tag + ' catalyst equation balances'); }
  ok(!/\b\d+(\.\d+)?\s?(mg|µg|mcg)\b/i.test(JSON.stringify(u.hazard || '')), tag + ' hazard gives no doses');
});
eq(EU.el.filter(u => u.card === 'MAIN').length, 49, '49 card lines named the main use before');
ok(EU.el.find(u => u.s === 'Y').unranked && EU.el.find(u => u.s === 'Rn').hazard, 'yttrium unranked; radon a hazard');
ok(['Ne', 'Ge', 'Se', 'Zr', 'Ru', 'Sm', 'Lu', 'Hg', 'Yb'].every(s => EU.el.find(u => u.s === s).dispute), 'disputed uses marked');
/* ---------- the service worker: every file of the app is in SHELL, and the versions match ---------- */
const root = join(here, '..'), sw = readFileSync(join(root, 'sw.js'), 'utf8');
const shell = sw.slice(sw.indexOf('const SHELL'), sw.indexOf('];'));
const walk = d => readdirSync(join(root, d), { withFileTypes: true }).flatMap(f => (f.isDirectory() ? walk(d + '/' + f.name) : [d + '/' + f.name]));
['js', 'css', 'data', 'fonts'].flatMap(walk).filter(f => !(f.startsWith('fonts/') && f.endsWith('.txt'))).forEach(f => ok(shell.includes(`'./${f}'`), f + ' is in SHELL'));
const core = readFileSync(join(root, 'js/engine/core.js'), 'utf8');
ok(core.includes(`VERSION = '${/const VERSION = '([^']+)'/.exec(sw)[1]}'`), 'VERSION in sw.js and core.js match');
ok(/const PREFIX = 'chemistry-practice-1-';/.test(sw), 'cache prefix chemistry-practice-1-');
ok(JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')).id === '/CHEMISTRY-PRACTICE-1/', 'manifest id /CHEMISTRY-PRACTICE-1/');
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
