/* Lessons: zones 1–3 (Inside the atom, Electron shells, The periodic table). No DOM.
   As in Drill, a lesson is an idea, a few points, a picture and question makers for four stages, 20 questions in all:
   1 key move · 2 fill the step · 3 whole question · 4 speed round.
   A question is { kind: 'num' | 'choice', prompt, answer, choices?, pic?, hint?, why?, target? }.
   pic is drawn by the UI: { t: 'atom', z, charge } · { t: 'tile', z } · { t: 'spot', z } · { t: 'nuclide', z, a } · { t: 'arr', sh } */
import { pick, rnd, shuffle } from './core.js';
import { BY, CAT, EL, ionName, ionShells, kindOf, nobleLike, valence } from './elements.js';
import { LESSONS_R3, ZONES_R3 } from './lessons-r3.js';
import { LESSONS_R4, ZONES_R4 } from './lessons-r4.js';
import { LESSONS_R5, ZONES_R5 } from './lessons-r5.js';

export const STAGES = [[1, 3], [2, 3], [3, 7], [4, 7]];
export const STAGE_TAG = { 1: 'Key move', 2: 'Fill the step', 3: 'Whole question', 4: 'Speed round' };
export const PASS = 18;                  /* of 20: the lesson counts as learned */
export const CHECK_N = 12, CHECK_PASS = 11;

const nm = e => e.n.toLowerCase();       /* names inside a sentence: "a sodium atom" */
const arr = sh => sh.join(', ');
const range = (a, b) => EL.filter(e => e.z >= a && e.z <= b);
const FIRST20 = () => range(1, 20);
const MAINS = max => EL.filter(e => e.z <= max && e.g && (e.g <= 2 || e.g >= 13));
/* a choice question: the answer and up to three others, shuffled, no repeats */
function choice(prompt, answer, others, extra) {
  const seen = new Set([answer]), list = [answer];
  shuffle(others).forEach(o => { if (!seen.has(o) && list.length < 4) { seen.add(o); list.push(o); } });
  return Object.assign({ kind: 'choice', prompt, answer, choices: shuffle(list) }, extra || {});
}
const num = (prompt, answer, extra) => Object.assign({ kind: 'num', prompt, answer }, extra || {});

/* isotopes students meet: [z, mass numbers] */
const ISOTOPES = [[1, [1, 2, 3]], [3, [6, 7]], [5, [10, 11]], [6, [12, 13, 14]], [7, [14, 15]], [8, [16, 17, 18]], [10, [20, 22]],
  [12, [24, 25, 26]], [17, [35, 37]], [19, [39, 41]], [29, [63, 65]], [35, [79, 81]], [92, [235, 238]]];
/* the ion each simple element forms (first 20, the ones school books give) */
const IONS = { 3: 1, 4: 2, 11: 1, 12: 2, 13: 3, 19: 1, 20: 2, 7: -3, 8: -2, 9: -1, 15: -3, 16: -2, 17: -1 };

export const ZONES = [
  { id: 'atom', name: 'Inside the atom', vi: 'Cấu tạo nguyên tử', lessons: ['particles', 'numbers', 'isotopes'] },
  { id: 'shells', name: 'Electron shells', vi: 'Lớp electron', lessons: ['shells', 'valence', 'ions'] },
  { id: 'table', name: 'The periodic table', vi: 'Bảng tuần hoàn', lessons: ['layout', 'families', 'trends'] }
].concat(ZONES_R3, ZONES_R4, ZONES_R5);

export const LESSONS = [
  /* ================= Zone 1: Inside the atom ================= */
  {
    id: 'particles', zone: 'atom', name: 'Protons, neutrons and electrons',
    idea: 'An atom is a tiny nucleus of protons and neutrons, with electrons moving around it.',
    points: [
      'A proton has a positive charge (+1). A neutron has no charge. Both sit in the nucleus and each has a mass of about 1.',
      'An electron has a negative charge (−1) and almost no mass: about 1/1836 of a proton.',
      'An atom has no overall charge, so it has as many electrons as protons. That number is the atomic number.'],
    pic: { t: 'atom', z: 6 }, cap: 'Carbon: 6 protons, 6 neutrons, 6 electrons',
    make(stage) {
      if (stage === 1) {
        return pick([
          () => choice('Which particle has no charge?', 'Neutron', ['Proton', 'Electron']),
          () => choice('Which particle has a positive charge?', 'Proton', ['Neutron', 'Electron']),
          () => choice('Which particle has a negative charge?', 'Electron', ['Proton', 'Neutron']),
          () => choice('Which particle has almost no mass?', 'Electron', ['Proton', 'Neutron']),
          () => choice('Where are the protons and neutrons?', 'In the nucleus', ['In the shells', 'Around the nucleus']),
          () => choice('Which two particles are in the nucleus?', 'Protons and neutrons', ['Protons and electrons', 'Neutrons and electrons'])
        ])();
      }
      const e = pick(stage === 4 ? FIRST20() : range(1, 36));
      const ask = pick(['protons', 'electrons']);
      if (stage === 2) return num(`${e.n} has atomic number ${e.z}. How many ${ask} are in one ${nm(e)} atom?`, e.z, { pic: { t: 'tile', z: e.z }, hint: 'Atomic number = number of protons = number of electrons' });
      if (stage === 3) return num(`How many ${ask} are in an atom of ${nm(e)}?`, e.z, { pic: { t: 'tile', z: e.z }, why: `${e.n}'s atomic number is ${e.z}, so it has ${e.z} protons and ${e.z} electrons.` });
      return num(`${ask[0].toUpperCase() + ask.slice(1)} in a ${nm(e)} atom?`, e.z, { target: 6000, why: `${e.n} is element ${e.z}.` });
    }
  },
  {
    id: 'numbers', zone: 'atom', name: 'Atomic number and mass number',
    idea: 'The atomic number counts protons. The mass number counts protons and neutrons together.',
    points: [
      'Atomic number (Z) = protons. It decides which element it is.',
      'Mass number (A) = protons + neutrons. Electrons are too light to count.',
      'So neutrons = mass number − atomic number. Sodium-23: 23 − 11 = 12 neutrons.',
      'In ²³₁₁Na the top number is the mass number and the bottom one the atomic number.'],
    pic: { t: 'nuclide', z: 11, a: 23 }, cap: 'Sodium-23: 11 protons, 12 neutrons',
    make(stage) {
      const e = pick(stage === 4 ? FIRST20() : EL.filter(o => o.z <= 56 && o.Ak === 'common'));
      const n = e.A - e.z;
      if (stage === 1) return num(`An atom has mass number ${e.A} and atomic number ${e.z}. How many neutrons does it have?`, n, { hint: 'Neutrons = mass number − atomic number' });
      if (stage === 2) {
        return pick([
          () => num(`How many neutrons are in this atom?`, n, { pic: { t: 'nuclide', z: e.z, a: e.A }, hint: `${e.A} − ${e.z} = ?` }),
          () => num(`An atom has ${e.z} protons and ${n} neutrons. What is its mass number?`, e.A, { hint: 'Mass number = protons + neutrons' })
        ])();
      }
      const ask = pick(['protons', 'neutrons', 'electrons', 'mass']);
      const ans = ask === 'neutrons' ? n : ask === 'mass' ? e.A : e.z;
      const q = ask === 'mass' ? `${e.n}-${e.A}: what is its mass number?` : `How many ${ask} are in an atom of ${nm(e)}-${e.A}?`;
      return num(q, ans, { pic: { t: 'nuclide', z: e.z, a: e.A }, target: stage === 4 ? 7000 : 0,
        why: `${e.n}-${e.A}: ${e.z} protons, ${e.z} electrons, ${e.A} − ${e.z} = ${n} neutrons.` });
    }
  },
  {
    id: 'isotopes', zone: 'atom', name: 'Isotopes',
    idea: 'Isotopes are atoms of the same element with different numbers of neutrons.',
    points: [
      'Same number of protons, so the same element with the same chemistry.',
      'Different numbers of neutrons, so different masses. We name them by mass number: carbon-12, carbon-14.',
      'The atomic mass on the table is an average of the isotopes. Chlorine is about 3/4 chlorine-35 and 1/4 chlorine-37, so 35.45.'],
    pic: { t: 'pair', z: 6, a: [12, 14] }, cap: 'Carbon-12 and carbon-14: 6 protons each, 6 and 8 neutrons',
    make(stage) {
      const [z, masses] = pick(ISOTOPES), e = BY(z), a = pick(masses);
      if (stage === 1) {
        return pick([
          () => choice(`Carbon-12 and carbon-14 have different numbers of…`, 'neutrons', ['protons', 'electrons']),
          () => choice(`Two isotopes of an element have the same number of…`, 'protons', ['neutrons', 'nucleons']),
          () => choice(`Do isotopes of one element react in the same way?`, 'Yes: same electrons', ['No: different neutrons', 'Only the heavier one reacts'])
        ])();
      }
      if (stage === 2) return num(`${e.n} has ${z} protons. How many neutrons are in ${nm(e)}-${a}?`, a - z, { hint: `${a} − ${z} = ?` });
      const kinds = [
        () => num(`How many neutrons are in ${nm(e)}-${a}?`, a - z, { pic: { t: 'tile', z }, why: `${e.n} has ${z} protons: ${a} − ${z} = ${a - z}.` }),
        () => {
          const other = pick(masses.filter(m => m !== a));
          const next = BY(z + 1), prev = BY(Math.max(1, z - 1));
          return choice(`Which is an isotope of ${nm(e)}-${a}?`, `${e.n}-${other}`,
            [`${next.n}-${a}`, `${prev.n}-${a}`, `${next.n}-${other}`].filter(s => !s.startsWith(e.n)),
            { why: `An isotope has the same number of protons, so it is still ${nm(e)}.` });
        }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 7000 } : {});
    }
  },
  /* ================= Zone 2: Electron shells ================= */
  {
    id: 'shells', zone: 'shells', name: 'Filling the shells',
    idea: 'Electrons sit in shells around the nucleus. For the first 20 elements: 2 in the first shell, then 8, then 8, then the rest.',
    points: [
      'The first shell holds at most 2 electrons. The second holds 8.',
      'For the first 20 elements, the third shell takes 8 before the fourth starts.',
      'Write the arrangement shell by shell: sodium is 2, 8, 1.',
      'This 2, 8, 8 rule stops at calcium (20). After that, the third shell fills up to 18 later on: iron is 2, 8, 14, 2.'],
    pic: { t: 'atom', z: 11 }, cap: 'Sodium: 2, 8, 1',
    make(stage) {
      const e = pick(range(3, 20));
      if (stage === 1) {
        return pick([
          () => num('How many electrons can the first shell hold?', 2),
          () => num('How many electrons can the second shell hold?', 8),
          () => num(`${e.n} has ${e.z} electrons: ${e.sh.slice(0, -1).join(' + ')} + ? What goes in the outer shell?`, valence(e), { hint: `${e.z} − ${e.sh.slice(0, -1).reduce((s, x) => s + x, 0)} = ?` })
        ])();
      }
      if (stage === 2) {
        const i = rnd(0, e.sh.length - 1);
        return num(`${e.n} has ${e.z} electrons. How many are in shell ${i + 1}?`, e.sh[i], { hint: 'Fill 2, then 8, then 8' });
      }
      const wrong = fakeArrangements(e.sh);
      return choice(stage === 3 ? `What is the electron arrangement of ${nm(e)} (${e.z} electrons)?` : `Electron arrangement of ${nm(e)}?`,
        arr(e.sh), wrong.map(arr), { target: stage === 4 ? 6000 : 0, why: `${e.z} electrons: ${arr(e.sh)}.` });
    }
  },
  {
    id: 'valence', zone: 'shells', name: 'Outer electrons',
    idea: 'The electrons in the outer shell decide how an element reacts.',
    points: [
      'The outer-shell electrons are called valence electrons.',
      'In groups 1 and 2 the group number is the number of outer electrons. In groups 13 to 18 take away 10: chlorine, group 17, has 7.',
      'Helium is the exception: it sits in group 18 with only 2.',
      'The number of shells is the period number: sodium, 2, 8, 1, is in period 3.'],
    pic: { t: 'atom', z: 17 }, cap: 'Chlorine: 7 outer electrons',
    make(stage) {
      if (stage === 1) {
        const e = pick(range(3, 20));
        return num(`An atom has the arrangement ${arr(e.sh)}. How many outer electrons does it have?`, valence(e), { pic: { t: 'arr', sh: e.sh } });
      }
      if (stage === 2) {
        const e = pick(range(3, 20));
        return pick([
          () => num(`${e.n} is ${arr(e.sh)}. How many outer electrons?`, valence(e), { pic: { t: 'atom', z: e.z } }),
          () => num(`${e.n} is ${arr(e.sh)}. Which period is it in?`, e.p, { pic: { t: 'atom', z: e.z }, hint: 'Count the shells' })
        ])();
      }
      const e = pick(MAINS(56).filter(o => o.z !== 2 || stage === 3));
      const v = e.z === 2 ? 2 : e.g <= 2 ? e.g : e.g - 10;
      return num(stage === 3 ? `${e.n} is in group ${e.g}. How many outer electrons does it have?` : `Outer electrons in ${nm(e)}?`, v,
        { pic: { t: 'spot', z: e.z }, target: stage === 4 ? 6000 : 0, why: e.z === 2 ? 'Helium has only 2 electrons in all.' : `Group ${e.g}: ${v} outer electrons.` });
    }
  },
  {
    id: 'ions', zone: 'shells', name: 'Ions: losing and gaining electrons',
    idea: 'Atoms lose or gain electrons to end up with a full outer shell, like a noble gas. Then they are ions.',
    points: [
      'Metals lose their outer electrons and become positive ions: sodium 2, 8, 1 loses 1 and becomes Na⁺, 2, 8.',
      'Non-metals gain electrons and become negative ions: chlorine 2, 8, 7 gains 1 and becomes Cl⁻, 2, 8, 8.',
      'Charge = protons − electrons. Na⁺ has 11 protons and 10 electrons.',
      'Na⁺ has the same arrangement as neon, and Cl⁻ the same as argon.'],
    pic: { t: 'ion', z: 11, charge: 1 }, cap: 'Na loses one electron: Na⁺ is 2, 8',
    make(stage) {
      const z = +pick(Object.keys(IONS)), e = BY(z), c = IONS[z], ion = ionName(e.s, c), sh = ionShells(e, c);
      if (stage === 1) {
        return pick([
          () => choice(`${e.n} ${c > 0 ? 'loses' : 'gains'} ${Math.abs(c)} electron${Math.abs(c) > 1 ? 's' : ''}. Which ion does it form?`, ion,
            [ionName(e.s, -c), ionName(e.s, c > 0 ? c + 1 : c - 1), ionName(e.s, c > 0 ? -c - 1 : -c + 1)]),
          () => choice('Metals usually form…', 'positive ions', ['negative ions', 'no ions']),
          () => choice('Non-metals usually form…', 'negative ions', ['positive ions', 'no ions'])
        ])();
      }
      if (stage === 2) return num(`How many electrons does ${ion} have? (${e.n} has ${z} protons.)`, z - c, { pic: { t: 'tile', z }, hint: `${z} ${c > 0 ? '−' : '+'} ${Math.abs(c)} = ?` });
      if (stage === 3 || rng2()) {
        return choice(`Which ion does ${nm(e)} form? (${arr(e.sh)})`, ion,
          [ionName(e.s, -c), ionName(e.s, c > 0 ? c + 1 : c - 1), ionName(e.s, c > 0 ? -c - 1 : -c + 1), ionName(e.s, c > 0 ? c + 2 : c - 2)].filter(x => x !== e.s),
          { target: stage === 4 ? 6000 : 0, why: `${e.n} ${c > 0 ? 'loses' : 'gains'} ${Math.abs(c)} to get ${arr(sh)}: ${ion}.` });
      }
      const ng = nobleLike(sh);
      return choice(`${ion} has the same electron arrangement as which noble gas?`, ng.n, ['Helium', 'Neon', 'Argon', 'Krypton'],
        { target: 7000, why: `${ion} is ${arr(sh)}, like ${nm(ng)}.` });
    }
  },
  /* ================= Zone 3: The periodic table ================= */
  {
    id: 'layout', zone: 'table', name: 'Groups and periods',
    idea: 'Rows are periods and columns are groups. The period gives the number of shells; the group gives the outer electrons.',
    points: [
      'A period is a row (1 to 7). Each new period starts a new shell.',
      'A group is a column (1 to 18). Elements in a group have the same number of outer electrons, so they react alike.',
      'Vietnamese books also number groups IA to VIIIA and IB to VIIIB: group 17 is VIIA.',
      'The two rows at the bottom (lanthanides and actinides) belong inside periods 6 and 7. They sit apart only to keep the table narrow.'],
    pic: { t: 'spot', z: 17 }, cap: 'Chlorine: period 3, group 17',
    make(stage) {
      if (stage === 1) {
        const e = pick(range(3, 20));
        return num(`${e.n} is ${arr(e.sh)}. Which period is it in?`, e.p, { pic: { t: 'arr', sh: e.sh }, hint: 'Number of shells = period' });
      }
      const pool = stage === 2 ? range(1, 20) : EL.filter(o => o.z <= 56 && o.g);
      const e = pick(pool), ask = pick(['period', 'group']);
      return num(`Which ${ask} is ${nm(e)} in?${ask === 'group' ? ' (1–18)' : ''}`, ask === 'period' ? e.p : e.g,
        { pic: { t: 'spot', z: e.z }, target: stage === 4 ? 6000 : 0, why: `${e.n}: period ${e.p}, group ${e.g} (${e.gr}).` });
    }
  },
  {
    id: 'families', zone: 'table', name: 'Metals, non-metals and families',
    idea: 'Metals are on the left and in the middle, non-metals at the top right, and metalloids on the staircase between them.',
    points: [
      'Group 1, the alkali metals: soft metals that react quickly with water.',
      'Group 17, the halogens: reactive non-metals that form salts with metals.',
      'Group 18, the noble gases: very unreactive, because their outer shell is full.',
      'The block in the middle is the transition metals: iron, copper, gold.'],
    pic: { t: 'spot', z: 14 }, cap: 'Silicon: a metalloid on the staircase',
    make(stage) {
      const pool = EL.filter(o => o.z <= (stage <= 2 ? 20 : 56));
      const e = pick(pool);
      if (stage === 1) return choice(`Is ${nm(e)} a metal, a non-metal or a metalloid?`, cap1(kindOf(e)), ['Metal', 'Non-metal', 'Metalloid'], { pic: { t: 'spot', z: e.z } });
      if (stage === 4 && rng2()) {
        const fam = pick(['alkali', 'halogen', 'noble', 'alkaline']), right = pick(EL.filter(o => o.cat === fam && o.z <= 56));
        return choice(`Which of these is ${fam === 'alkali' ? 'an alkali metal' : fam === 'alkaline' ? 'an alkaline earth metal' : 'a ' + CAT[fam].one.toLowerCase()}?`,
          right.n, shuffle(EL.filter(o => o.cat !== fam && o.z <= 36)).slice(0, 3).map(o => o.n), { target: 6000 });
      }
      const fams = ['alkali', 'alkaline', 'transition', 'post', 'metalloid', 'nonmetal', 'halogen', 'noble'].map(c => CAT[c].one);
      return choice(`Which family is ${nm(e)} in?`, CAT[e.cat].one, fams, { pic: stage <= 3 ? { t: 'spot', z: e.z } : null, target: stage === 4 ? 6000 : 0 });
    }
  },
  {
    id: 'trends', zone: 'table', name: 'Trends across and down',
    idea: 'Across a period, atoms get smaller and hold their electrons more tightly. Down a group, they get bigger.',
    points: [
      'Down a group: one more shell each time, so the atoms get bigger.',
      'Across a period: more protons pull the same shells in, so the atoms get smaller.',
      'Electronegativity, how strongly an atom pulls shared electrons, rises across a period and falls down a group. Fluorine is the highest.',
      'In group 1, reactivity rises down the group: potassium reacts more violently with water than sodium.'],
    pic: { t: 'pair2', zs: [3, 11] }, cap: 'Lithium and sodium: sodium has one more shell',
    make(stage) {
      if (stage === 1) {
        const [a, b] = sameGroupPair();
        return choice(`Which atom is bigger: ${a.n} or ${b.n}?`, b.n, [a.n], { why: `${b.n} is lower in the group, with more shells.` });
      }
      if (stage === 2) {
        const [a, b] = samePeriodPair();
        return choice(`Which atom is smaller: ${a.n} or ${b.n}?`, b.n, [a.n], { pic: { t: 'spots', zs: [a.z, b.z] }, why: `${b.n} is further right in the period.` });
      }
      const kinds = [
        () => { const [a, b] = sameGroupPair(); return choice(`Which atom is bigger: ${a.n} or ${b.n}?`, b.n, [a.n], { why: `Lower in the group means more shells.` }); },
        () => { const [a, b] = samePeriodPair(); return choice(`Which atom is smaller: ${a.n} or ${b.n}?`, b.n, [a.n], { why: `Further right in the period means a stronger pull.` }); },
        () => { const [a, b] = enPair(); return choice(`Which is more electronegative: ${a.n} or ${b.n}?`, b.n, [a.n], { why: `${b.n} ${b.en} against ${a.n} ${a.en} (Pauling scale).` }); },
        () => { const [a, b] = sameGroupPair([1]); return choice(`Which reacts more violently with water: ${a.n} or ${b.n}?`, b.n, [a.n], { why: `Down group 1 the outer electron is further out and easier to lose.` }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 6000 } : { pic: null });
    }
  }
];
LESSONS.push(...LESSONS_R3, ...LESSONS_R4, ...LESSONS_R5);
export const LESSON = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export const ZONE = Object.fromEntries(ZONES.map(z => [z.id, z]));

const cap1 = s => s[0].toUpperCase() + s.slice(1);
function rng2() { return rnd(0, 1) === 1; }
/* three wrong arrangements that a student might write */
function fakeArrangements(sh) {
  const total = sh.reduce((s, x) => s + x, 0), out = [];
  const add = a => { if (a.every(x => x > 0) && a.join() !== sh.join() && !out.some(o => o.join() === a.join())) out.push(a); };
  if (sh.length > 1) add(sh.slice(0, -2).concat([sh[sh.length - 2] - 1, sh[sh.length - 1] + 1]));
  add([2, 8, total - 10].filter(x => x > 0));
  if (total > 2) add([2, total - 2]);
  if (total > 10) add([2, 8, 8, total - 18].filter(x => x > 0));
  add(sh.slice().reverse());
  if (total > 4) add([8, total - 8].filter(x => x > 0));
  add([total]);
  return out.slice(0, 3);
}
/* main-group pairs (noble gases left out), the second is the answer */
function sameGroupPair(groups) {
  const g = pick(groups || [1, 2, 13, 14, 15, 16, 17]);
  const col = EL.filter(e => e.g === g && e.p >= 2 && e.p <= 6);
  let i = rnd(0, col.length - 2), j = rnd(i + 1, col.length - 1);
  return [col[i], col[j]];
}
function samePeriodPair() {
  const p = rnd(2, 5);
  const row = EL.filter(e => e.p === p && e.g && (e.g <= 2 || (e.g >= 13 && e.g <= 17)));
  let i = rnd(0, row.length - 2), j = rnd(i + 1, row.length - 1);
  return [row[i], row[j]];
}
/* electronegativity pairs that follow the trend in the data (so no exceptions are asked) */
function enPair() {
  for (let k = 0; k < 50; k++) {
    const [a, b] = rnd(0, 1) ? samePeriodPair() : sameGroupPair([1, 2, 15, 16, 17]).reverse();
    if (a.en != null && b.en != null && b.en > a.en) return [a, b];
  }
  return [BY(11), BY(17)];
}

/* the 20 questions of a lesson, in stage order */
export function lessonQuestions(id) {
  const l = LESSON[id], out = [];
  STAGES.forEach(([stage, n]) => {
    for (let i = 0; i < n; i++) out.push(fresh(() => l.make(stage), out, { stage, lesson: id }));
  });
  return out;
}
/* a zone check: 12 whole questions across the zone's lessons */
export function checkQuestions(zoneId) {
  const ls = ZONE[zoneId].lessons, out = [];
  for (let i = 0; i < CHECK_N; i++) { const id = ls[i % ls.length]; out.push(fresh(() => LESSON[id].make(i % 2 ? 4 : 3), out, { stage: 3, lesson: id })); }
  return shuffle(out);
}
/* a short review of a learned lesson (Daily review) */
export function reviewQuestions(id, n) {
  const out = [];
  /* body lessons (elements-v5) start their review with a hands-on scene question */
  const hands = LESSON[id].zone === 'body' ? 1 : 0;
  for (let i = 0; i < n; i++) out.push(fresh(() => LESSON[id].make(i < hands ? 1 : i % 2 ? 4 : 3), out, { stage: i < hands ? 1 : 3, lesson: id }));
  return out;
}
/* a question not asked already in this run, if one can be found */
function fresh(make, out, extra) {
  let q;
  for (let k = 0; k < 12; k++) { q = make(); if (!out.some(o => o.prompt === q.prompt)) break; }
  return Object.assign(q, extra);
}
