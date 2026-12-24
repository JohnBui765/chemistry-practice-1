/* Checks of the data and the lessons, without a browser: node tests/engine.test.mjs */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { withSeed } from '../js/engine/core.js';
import { BY, EL, buildOrder, ionShells, matchName, neighbours, nobleLike, setElements, subshells } from '../js/engine/elements.js';
import { LESSON, LESSONS, ZONES, checkQuestions, lessonQuestions } from '../js/engine/lessons.js';
import { AR, EQUATIONS, MOLAR, atomsOf, mr, sideAtoms } from '../js/engine/lessons-r4.js';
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
eq(LESSONS.length, 24, 'twenty-four lessons');
eq(ZONES.map(z => z.lessons.length), [3, 3, 3, 3, 3, 3, 3, 3], 'three per zone');
eq(ZONES.map(z => z.id), ['atom', 'shells', 'table', 'subshells', 'ionic', 'covalent', 'equations', 'moles'], 'eight zones in order');
for (let seed = 1; seed <= 50; seed++) {
  withSeed(seed, () => {
    LESSONS.forEach(l => {
      const qs = lessonQuestions(l.id);
      ok(qs.length === 20, l.id + ' has 20 questions');
      qs.forEach((q, i) => {
        const tag = `${l.id} seed ${seed} q${i + 1} "${q.prompt}"`;
        ok(typeof q.prompt === 'string' && q.prompt.length > 5 && !/undefined|\bNaN\b|null/.test(q.prompt), tag + ' prompt');
        if (q.kind === 'num') ok((q.dec ? Number.isFinite(q.answer) && String(q.answer).length <= 7 : Number.isInteger(q.answer)) && q.answer >= 0 && q.answer < 10000, tag + ' number answer ' + q.answer);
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
/* ---------- the word lists (elements-v2): the owner's format, numbered from 1 in each section ---------- */
const vocab = readFileSync(join(here, '..', 'data', 'vocabulary.txt'), 'utf8');
const wr = setWords(vocab);
eq(wr.problems, [], 'every vocabulary line parses');
eq(SECTIONS.map(s => s.words.length).reduce((a, b) => a + b, 0), 409, 'word count');
eq(SECTIONS.map(s => s.id), ['atom', 'shells', 'table', 'process', 'water', 'aluminium', 'salt', 'iron', 'cement', 'fertiliser', 'subshells', 'ionic', 'covalent', 'ironbody', 'zincbody', 'equations', 'moles', 'photo', 'nitrogen', 'soap', 'cooker'], 'sections in order');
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
eq(body.pages.map(p => p.id), ['ironbody', 'zincbody'], 'body pages');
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
