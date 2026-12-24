/* Lessons for zones 4–6 (elements-v3): Subshells and the filling order, Ions and ionic bonding, Covalent bonding. No DOM.
   Same shape as lessons.js: an idea, points, a picture and a make(stage) for the four stages.
   Every prompt names what it asks about, so a question still reads right on a worksheet without its picture.
   New pictures (drawn by ui/bondpics.js): { t: 'boxes', z } · { t: 'order' } · { t: 'dc', m } · { t: 'transfer', cat, an } · { t: 'lattice' } */
import { pick, rnd, shuffle } from './core.js';
import { BY, EL, capOf, subshells, sup } from './elements.js';

/* ---------- small helpers (the same as in lessons.js) ---------- */
function choice(prompt, answer, others, extra) {
  const seen = new Set([answer]), list = [answer];
  shuffle(others).forEach(o => { if (!seen.has(o) && list.length < 4) { seen.add(o); list.push(o); } });
  return Object.assign({ kind: 'choice', prompt, answer, choices: shuffle(list) }, extra || {});
}
const num = (prompt, answer, extra) => Object.assign({ kind: 'num', prompt, answer }, extra || {});
const nm = e => e.n.toLowerCase();
const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const sub = n => String(n).split('').map(d => SUB[+d]).join('');
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/* ================= subshells ================= */
export const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
/* written order (by shell, as Cambridge and the Vietnamese books write it): 1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁶ 4s² */
export const cfgText = subs => subs.map(([n, l, k]) => n + l + sup(k)).join(' ');
export const fullCfg = e => cfgText(subshells(e));
export function unpaired(subs) {
  return subs.reduce((t, [, l, k]) => { const b = capOf(l) / 2; return t + (k <= b ? k : 2 * b - k); }, 0);
}
/* wrong configurations a student might write, all different from the right one */
function fakeCfgs(e) {
  const s = subshells(e), right = cfgText(s), out = new Set();
  const total = e.z;
  /* 1. fill by the order but put 3d before 4s (the shell picture) */
  if (total > 18) {
    let left = total - 18; const f = [[1, 's', 2], [2, 's', 2], [2, 'p', 6], [3, 's', 2], [3, 'p', 6]];
    const d = Math.min(10, left); f.push([3, 'd', d]); left -= d;
    if (left > 0) { const s4 = Math.min(2, left); f.push([4, 's', s4]); left -= s4; }
    if (left > 0) f.push([4, 'p', left]);
    out.add(cfgText(f));
  }
  /* 2. one electron moved between the last two subshells */
  if (s.length > 1) {
    const f = s.map(x => x.slice()), a = f[f.length - 1], b = f[f.length - 2];
    if (b[2] > 1) { b[2]--; a[2]++; out.add(cfgText(f.filter(x => x[2] <= capOf(x[1]) + 2))); }
  }
  /* 3. one electron too many in the last subshell */
  { const f = s.map(x => x.slice()); f[f.length - 1][2]++; out.add(cfgText(f)); }
  /* 4. one too few */
  { const f = s.map(x => x.slice()); f[f.length - 1][2]--; out.add(cfgText(f.filter(x => x[2] > 0))); }
  /* 5. p overfilled: 2p⁸ in place of 2p⁶ 3s² */
  if (total >= 12 && total <= 18) { const f = [[1, 's', 2], [2, 's', 2], [2, 'p', 8]]; if (total > 12) f.push([3, 's', total - 12]); out.add(cfgText(f)); }
  out.delete(right);
  return [...out];
}

/* ================= ions and formulae ================= */
/* name, symbol, charge; poly = an ion of more than one atom (it gets brackets when there are two or more) */
export const CATIONS = [
  ['lithium', 'Li', 1], ['sodium', 'Na', 1], ['potassium', 'K', 1], ['silver', 'Ag', 1], ['ammonium', 'NH₄', 1, 1],
  ['magnesium', 'Mg', 2], ['calcium', 'Ca', 2], ['zinc', 'Zn', 2], ['copper(II)', 'Cu', 2], ['iron(II)', 'Fe', 2],
  ['iron(III)', 'Fe', 3], ['aluminium', 'Al', 3]
].map(([name, s, c, poly]) => ({ name, s, c, poly: !!poly }));
export const ANIONS = [
  ['fluoride', 'F', -1], ['chloride', 'Cl', -1], ['bromide', 'Br', -1], ['iodide', 'I', -1], ['hydroxide', 'OH', -1, 1], ['nitrate', 'NO₃', -1, 1],
  ['oxide', 'O', -2], ['sulfide', 'S', -2], ['sulfate', 'SO₄', -2, 1], ['carbonate', 'CO₃', -2, 1], ['nitride', 'N', -3]
].map(([name, s, c, poly]) => ({ name, s, c, poly: !!poly }));
/* pairs left out because the compound does not exist as a simple ionic solid, or is not met at school */
const SKIP = ['silver hydroxide', 'ammonium hydroxide', 'aluminium carbonate', 'iron(III) carbonate', 'copper(II) iodide', 'iron(III) iodide',
  'iron(III) sulfide', 'ammonium oxide', 'ammonium sulfide', 'ammonium nitride', 'silver nitride', 'zinc nitride', 'copper(II) nitride', 'iron(II) nitride',
  'iron(III) nitride', 'aluminium nitride', 'potassium nitride', 'sodium nitride', 'silver oxide', 'silver sulfide', 'aluminium sulfide', 'copper(II) carbonate'];
export const ionText = i => i.s + sup((Math.abs(i.c) > 1 ? Math.abs(i.c) : '') + (i.c > 0 ? '+' : '-'));
const part = (i, n) => (n === 1 ? i.s : i.poly ? '(' + i.s + ')' + sub(n) : i.s + sub(n));
export function counts(cat, an) { const g = gcd(cat.c, -an.c); return [-an.c / g, cat.c / g]; }
export function formula(cat, an) { const [a, b] = counts(cat, an); return part(cat, a) + part(an, b); }
export const compounds = () => CATIONS.flatMap(cat => ANIONS.map(an => ({ cat, an, name: cat.name + ' ' + an.name }))).filter(x => !SKIP.includes(x.name));
function fakeFormulae(cat, an) {
  const [a, b] = counts(cat, an), right = formula(cat, an), out = new Set();
  const plain = (i, n) => (n === 1 ? i.s : i.s + sub(n));
  out.add(cat.s + an.s);                                  /* not balanced */
  out.add(part(cat, b) + part(an, a));                     /* the counts swapped */
  if (a * b > 1 || cat.poly || an.poly) out.add(plain(cat, a) + plain(an, b));   /* brackets left out */
  out.add(part(cat, a * 2) + part(an, b * 2));             /* not the simplest ratio */
  out.add(part(cat, a + 1) + part(an, b));
  out.delete(right);
  return [...out].filter(f => f !== right);
}
/* the main-group pairs for electron transfer (atoms, not compound ions) */
const TRANSFER = [[3, 9], [3, 8], [11, 17], [11, 8], [11, 16], [19, 17], [19, 8], [12, 8], [12, 17], [12, 16], [20, 17], [20, 8], [13, 8], [13, 17], [13, 9], [12, 7], [3, 7]];
const ION_OF = { 3: 1, 11: 1, 19: 1, 12: 2, 20: 2, 13: 3, 9: -1, 17: -1, 8: -2, 16: -2, 7: -3 };
const asIon = z => ({ name: nm(BY(z)), s: BY(z).s, c: ION_OF[z], poly: false });
export function transferOf(a, b) {
  const cat = asIon(a), an = asIon(b), [nc, na] = counts(cat, an);
  return { cat, an, nc, na, moved: nc * cat.c, f: formula(cat, an) };
}
const ANION_NAME = { 9: 'fluoride', 17: 'chloride', 8: 'oxide', 16: 'sulfide', 7: 'nitride' };
const tName = (a, b) => nm(BY(a)) + ' ' + ANION_NAME[b];

/* ================= covalent molecules ================= */
/* centre atom, then the outer atoms with the bond order to each (angles are for the picture) */
export const MOLS = {
  H2: { f: 'H₂', name: 'hydrogen', c: 'H', out: [['H', 1, 0]] },
  Cl2: { f: 'Cl₂', name: 'chlorine', c: 'Cl', out: [['Cl', 1, 0]] },
  HCl: { f: 'HCl', name: 'hydrogen chloride', c: 'Cl', out: [['H', 1, 0]] },
  O2: { f: 'O₂', name: 'oxygen', c: 'O', out: [['O', 2, 0]] },
  N2: { f: 'N₂', name: 'nitrogen', c: 'N', out: [['N', 3, 0]] },
  H2O: { f: 'H₂O', name: 'water', c: 'O', out: [['H', 1, 180], ['H', 1, 0]] },
  NH3: { f: 'NH₃', name: 'ammonia', c: 'N', out: [['H', 1, 180], ['H', 1, 0], ['H', 1, 270]] },
  CH4: { f: 'CH₄', name: 'methane', c: 'C', out: [['H', 1, 180], ['H', 1, 0], ['H', 1, 90], ['H', 1, 270]] },
  CO2: { f: 'CO₂', name: 'carbon dioxide', c: 'C', out: [['O', 2, 180], ['O', 2, 0]] }
};
export const OUTER = { H: 1, C: 4, N: 5, O: 6, F: 7, Cl: 7, Br: 7, I: 7, S: 6, P: 5 };
export const BONDS = { H: 1, C: 4, N: 3, O: 2, F: 1, Cl: 1, Br: 1, I: 1, S: 2, P: 3 };
const SYMNAME = { H: 'hydrogen', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', Cl: 'chlorine', Br: 'bromine', I: 'iodine', S: 'sulfur', P: 'phosphorus' };
export function molCounts(m) {
  const M = MOLS[m], shared = M.out.reduce((t, o) => t + o[1], 0);
  const lpC = (OUTER[M.c] - shared) / 2, lpOut = M.out.map(([s, o]) => (OUTER[s] - o) / 2);
  return { shared, lpC, lpOut, lone: lpC + lpOut.reduce((a, b) => a + b, 0), electrons: shared * 2 };
}
const BONDWORD = { 1: 'a single bond', 2: 'a double bond', 3: 'a triple bond' };
/* the kind of structure: [substance, kind] */
const STRUCT = [['water', 'simple molecular'], ['methane', 'simple molecular'], ['carbon dioxide', 'simple molecular'], ['oxygen', 'simple molecular'],
  ['iodine', 'simple molecular'], ['ammonia', 'simple molecular'], ['diamond', 'giant covalent'], ['graphite', 'giant covalent'],
  ['silicon dioxide (sand)', 'giant covalent'], ['sodium chloride', 'giant ionic'], ['magnesium oxide', 'giant ionic'], ['calcium oxide', 'giant ionic'],
  ['copper', 'giant metallic'], ['iron', 'giant metallic'], ['aluminium', 'giant metallic']];
const KINDS = ['simple molecular', 'giant covalent', 'giant ionic', 'giant metallic'];
const FACTS = [
  ['Why does water boil at only 100 °C?', 'The forces between its molecules are weak', ['Its covalent bonds are weak', 'Its ions are free to move', 'It has a giant structure']],
  ['Why is diamond so hard?', 'Every carbon atom is held by four strong covalent bonds', ['Its molecules attract each other strongly', 'It has free electrons', 'Its ions are held in a lattice']],
  ['Why does graphite conduct electricity?', 'Each carbon atom has one electron that is free to move', ['It is a metal', 'Its layers are held by strong bonds', 'It contains ions']],
  ['Why can graphite be used in pencils?', 'Its layers slide over each other', ['It is a soft metal', 'Its atoms are joined by weak covalent bonds', 'It has a low melting point']],
  ['Why does sand (silicon dioxide) melt only at a very high temperature?', 'Many strong covalent bonds must be broken', ['The forces between its molecules are strong', 'Its ions attract strongly', 'It has free electrons']],
  ['Does a simple molecular substance such as sugar conduct electricity?', 'No: it has no free ions or electrons', ['Yes, when solid', 'Yes, always', 'Only when cold']],
  ['Why do metals conduct electricity?', 'Their outer electrons are free to move through the structure', ['Their ions move when solid', 'They have weak forces between molecules', 'They share electron pairs']],
  ['How many covalent bonds does each carbon atom make in graphite?', '3', ['4', '2', '1']],
  ['How many covalent bonds does each carbon atom make in diamond?', '4', ['3', '2', '6']]
];

/* ---------- the zones and lessons ---------- */
export const ZONES_R3 = [
  { id: 'subshells', name: 'Subshells and the filling order', vi: 'Phân lớp và thứ tự điền electron', lessons: ['sublevels', 'order', 'boxes'] },
  { id: 'ionic', name: 'Ions and ionic bonding', vi: 'Ion và liên kết ion', lessons: ['ioncharge', 'formulae', 'lattice'] },
  { id: 'covalent', name: 'Covalent bonding', vi: 'Liên kết cộng hoá trị', lessons: ['sharing', 'molecules', 'structures'] }
];
const upto = n => EL.filter(e => e.z <= n);
export const LESSONS_R3 = [
  /* ================= Zone 4: Subshells ================= */
  {
    id: 'sublevels', zone: 'subshells', name: 's, p, d and f subshells',
    idea: 'Each shell is split into subshells. An s subshell holds 2 electrons, p holds 6, d holds 10 and f holds 14.',
    points: [
      'Shell 1 has only 1s. Shell 2 has 2s and 2p. Shell 3 has 3s, 3p and 3d. Shell 4 adds 4f.',
      'Each subshell is made of orbitals, and an orbital holds 2 electrons: s has 1 orbital, p has 3, d has 5, f has 7.',
      'So shell n holds up to 2n² electrons: 2, 8, 18, 32.',
      'Oxygen is 1s² 2s² 2p⁴: the raised number counts the electrons in each subshell.'],
    pic: { t: 'boxes', z: 8 }, cap: 'Oxygen: 1s² 2s² 2p⁴',
    make(stage) {
      if (stage === 1) {
        const l = pick(['s', 'p', 'd', 'f']);
        return pick([
          () => num(`How many electrons can a ${l} subshell hold?`, capOf(l)),
          () => num(`How many orbitals are there in a ${l} subshell?`, capOf(l) / 2, { hint: 'Each orbital holds 2 electrons' })
        ])();
      }
      if (stage === 2) {
        const n = rnd(1, 4);
        return pick([
          () => num(`Shell ${n} can hold up to 2 × ${n}² electrons. How many is that?`, 2 * n * n, { hint: `2 × ${n * n} = ?` }),
          () => choice(`Which subshells does shell ${n} have?`, ['1s', '2s and 2p', '3s, 3p and 3d', '4s, 4p, 4d and 4f'][n - 1],
            ['1s', '2s and 2p', '3s, 3p and 3d', '4s, 4p, 4d and 4f', '2s, 2p and 2d', '3s and 3p'])
        ])();
      }
      const e = pick(EL.filter(o => o.z >= 3 && o.z <= (stage === 3 ? 36 : 20)));
      const subs = subshells(e), last = subs[subs.length - 1], pick1 = pick(subs);
      return pick([
        () => num(`${e.n} is ${fullCfg(e)}. How many electrons are in its ${pick1[0]}${pick1[1]} subshell?`, pick1[2], { pic: { t: 'boxes', z: e.z }, target: stage === 4 ? 7000 : 0 }),
        () => num(`${e.n} is ${fullCfg(e)}. How many subshells hold electrons?`, subs.length, { target: stage === 4 ? 7000 : 0, why: `${subs.map(x => x[0] + x[1]).join(', ')}: ${subs.length}.` }),
        () => choice(`In ${nm(e)} (${e.z} electrons), which subshell takes the last electrons by the filling order?`, ORDER.find(k => subs.some(x => x[0] + x[1] === k) && ORDER.indexOf(k) === Math.max(...subs.map(x => ORDER.indexOf(x[0] + x[1])))),
          ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p'], { target: stage === 4 ? 7000 : 0, why: `${e.n}: ${fullCfg(e)}. ${last[0]}${last[1]} is written last, but the filling order is 1s 2s 2p 3s 3p 4s 3d 4p.` })
      ])();
    }
  },
  {
    id: 'order', zone: 'subshells', name: 'The filling order: 4s before 3d',
    idea: 'Electrons go into the lowest-energy subshell first. 4s is lower in energy than 3d, so it fills first.',
    points: [
      'The order is 1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p, 5s… Follow the diagonal arrows on the chart.',
      'Potassium is 1s² 2s² 2p⁶ 3s² 3p⁶ 4s¹, not 3d¹. That is why the fourth shell starts before the third is full.',
      'A shorter way to write it starts with the noble gas before: potassium is [Ar] 4s¹.',
      'When a transition metal forms an ion it loses its 4s electrons first: Fe is [Ar] 3d⁶ 4s², Fe²⁺ is [Ar] 3d⁶.'],
    pic: { t: 'order' }, cap: 'Follow the arrows: 1s, 2s, 2p, 3s, 3p, 4s, 3d…',
    make(stage) {
      if (stage === 1) {
        const i = rnd(1, 9);
        return pick([
          () => choice('Which subshell fills first?', '4s', ['3d']),
          () => choice(`Which subshell comes straight after ${ORDER[i - 1]} in the filling order?`, ORDER[i], ORDER.slice(Math.max(0, i - 3), i + 4).filter(k => k !== ORDER[i - 1]), { pic: { t: 'order' } })
        ])();
      }
      if (stage === 2) {
        const e = pick(upto(30).filter(o => o.z > 2));
        return pick([
          () => {
            const subs = subshells(e), lastFill = subs.slice().sort((a, b) => ORDER.indexOf(b[0] + b[1]) - ORDER.indexOf(a[0] + a[1]))[0];
            const shown = subs.map(x => x === lastFill ? x[0] + x[1] + '?' : x[0] + x[1] + sup(x[2])).join(' ');
            return num(`${e.n} has ${e.z} electrons: ${shown}. What number goes in place of the question mark?`, lastFill[2], { hint: 'Add up the others and take them from the total' });
          },
          () => choice(`What is the noble-gas core in the short configuration of ${nm(e)}?`, '[' + ['He', 'Ne', 'Ar'][e.z <= 10 ? 0 : e.z <= 18 ? 1 : 2] + ']', ['[He]', '[Ne]', '[Ar]', '[Kr]'], { why: 'The core is the noble gas just before the element.' })
        ])();
      }
      const e = pick(EL.filter(o => o.z >= 3 && o.z <= (stage === 3 ? 30 : 20)));
      return choice(stage === 3 ? `What is the electron configuration of ${nm(e)} (${e.z} electrons)?` : `Configuration of ${nm(e)} (${e.z})?`, fullCfg(e), fakeCfgs(e),
        { target: stage === 4 ? 9000 : 0, why: `${e.n}: ${fullCfg(e)}.${e.z === 24 || e.z === 29 ? ' This is an exception: one 4s electron moves into 3d.' : ''}` });
    }
  },
  {
    id: 'boxes', zone: 'subshells', name: 'Orbital boxes and unpaired electrons',
    idea: 'Draw each orbital as a box. Two electrons share a box only with opposite spins, and in a subshell each box gets one electron before any box gets two.',
    points: [
      'Pauli: an orbital holds at most two electrons, drawn ↑↓.',
      "Hund's rule: in p and d, fill every box with one ↑ before pairing. Nitrogen's 2p³ is ↑ ↑ ↑, three unpaired electrons.",
      'Count the boxes with a single arrow: that is the number of unpaired electrons.',
      'Two exceptions: chromium is [Ar] 3d⁵ 4s¹ and copper is [Ar] 3d¹⁰ 4s¹. A half-full or full 3d is more stable.'],
    pic: { t: 'boxes', z: 7 }, cap: 'Nitrogen: three unpaired electrons in 2p',
    make(stage) {
      if (stage === 1) {
        const k = rnd(1, 6);
        return pick([
          () => num('How many electrons can one orbital (one box) hold?', 2),
          () => num(`A 2p subshell has ${k} electron${k > 1 ? 's' : ''}. How many are unpaired?`, k <= 3 ? k : 6 - k, { hint: 'One in each of the 3 boxes, then pair up' })
        ])();
      }
      if (stage === 2) {
        const k = rnd(1, 10);
        return num(`A 3d subshell has ${k} electron${k > 1 ? 's' : ''}. How many are unpaired?`, k <= 5 ? k : 10 - k, { hint: 'One in each of the 5 boxes first' });
      }
      const e = pick(EL.filter(o => o.z >= 1 && o.z <= (stage === 3 ? 36 : 18)));
      if (stage === 4 && rnd(0, 3) === 0) {
        return choice('Which of these elements is an exception to the filling order?', pick(['Chromium', 'Copper']), ['Iron', 'Zinc', 'Calcium', 'Nickel', 'Manganese', 'Scandium'], { target: 6000 });
      }
      const u = unpaired(subshells(e));
      return num(stage === 3 ? `How many unpaired electrons does a ${nm(e)} atom have? (${fullCfg(e)})` : `Unpaired electrons in ${nm(e)}? (${fullCfg(e)})`, u,
        { pic: { t: 'boxes', z: e.z }, target: stage === 4 ? 8000 : 0, why: `${e.n} has ${u} box${u === 1 ? '' : 'es'} with a single arrow.` });
    }
  },
  /* ================= Zone 5: Ions and ionic bonding ================= */
  {
    id: 'ioncharge', zone: 'ionic', name: 'Charges from the table',
    idea: 'The group tells you the charge of a main-group ion. Metals on the left lose electrons; non-metals on the right gain them.',
    points: [
      'Group 1 forms 1+ ions, group 2 forms 2+ ions, and aluminium (group 13) forms Al³⁺.',
      'Group 15 forms 3− ions, group 16 forms 2− ions, and group 17 forms 1− ions.',
      'Transition metals can form more than one ion. The Roman numeral gives the charge: iron(II) is Fe²⁺, iron(III) is Fe³⁺.',
      'A negative ion of one element ends in -ide: chlorine makes chloride, oxygen makes oxide.'],
    pic: { t: 'scene', s: 'transfer', a: 12, b: 8 }, cap: 'Play it: magnesium gives 2 electrons to oxygen, Mg²⁺ and O²⁻ attract',
    make(stage) {
      const z = +pick(Object.keys(ION_OF)), e = BY(z), c = ION_OF[z], i = asIon(z);
      const wrongs = [1, 2, 3, -1, -2, -3].filter(x => x !== c).map(x => ionText({ s: e.s, c: x }));
      if (stage === 1) {
        return pick([
          () => choice(`${e.n} is in group ${e.g}. Which ion does it form?`, ionText(i), wrongs),
          () => choice('Which kind of element usually forms negative ions?', 'Non-metals', ['Metals', 'Noble gases', 'Transition metals'])
        ])();
      }
      if (stage === 2) return num(`${e.n} has ${e.sh[e.sh.length - 1]} outer electrons. How many electrons does it ${c > 0 ? 'lose' : 'gain'} to form an ion?`, Math.abs(c), { hint: c > 0 ? 'Lose the outer ones' : 'Gain enough to make 8' });
      const kinds = [
        () => choice(`Which ion does ${nm(e)} form?`, ionText(i), wrongs, { pic: { t: 'spot', z }, why: `${e.n} is in group ${e.g}: ${ionText(i)}.` }),
        () => { const r = pick(CATIONS.filter(x => /\(/.test(x.name))); return choice(`What is the charge on the ${r.name.replace(/\(.*/, '')} ion in ${r.name} chloride?`, r.c + '+', ['1+', '2+', '3+', '4+'], { why: `The Roman numeral (${r.name.match(/\((\w+)\)/)[1]}) gives the charge.` }); },
        () => { const nz = pick([9, 17, 8, 16, 7, 35, 53]), n = BY(nz); const nmv = { 9: 'fluoride', 17: 'chloride', 8: 'oxide', 16: 'sulfide', 7: 'nitride', 35: 'bromide', 53: 'iodide' };
          return choice(`What is the negative ion of ${nm(n)} called?`, nmv[nz], [nm(n), nm(n) + 'ate', nm(n).replace(/ine$|ogen$|ur$|en$/, '') + 'ite'], { why: 'A one-element negative ion ends in -ide.' }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 6000 } : {});
    }
  },
  {
    id: 'formulae', zone: 'ionic', name: 'Writing ionic formulae',
    idea: 'The charges in an ionic compound add up to zero. Take enough of each ion to balance them.',
    points: [
      'Na⁺ and Cl⁻: one of each, NaCl. Mg²⁺ and Cl⁻: two Cl⁻ for one Mg²⁺, MgCl₂.',
      'Al³⁺ and O²⁻: 2 × 3+ = 6+ and 3 × 2− = 6−, so Al₂O₃.',
      'Compound ions stay together: hydroxide OH⁻, nitrate NO₃⁻, sulfate SO₄²⁻, carbonate CO₃²⁻, ammonium NH₄⁺. Put brackets round one when you need two or more: Ca(OH)₂.',
      'The name gives the ions: copper(II) sulfate is Cu²⁺ and SO₄²⁻, so CuSO₄.'],
    pic: { t: 'transfer', a: 12, b: 17 }, cap: 'One Mg²⁺ balances two Cl⁻: MgCl₂',
    make(stage) {
      const all = compounds(), x = pick(stage <= 2 ? all.filter(o => !o.cat.poly && !o.an.poly) : all);
      const [a, b] = counts(x.cat, x.an);
      if (stage === 1) {
        if (x.cat.c % -x.an.c === 0) return num(`How many ${ionText(x.an)} ions balance one ${ionText(x.cat)} ion?`, x.cat.c / -x.an.c, { hint: 'Make the charges add up to zero' });
        if (-x.an.c % x.cat.c === 0) return num(`How many ${ionText(x.cat)} ions balance one ${ionText(x.an)} ion?`, -x.an.c / x.cat.c, { hint: 'Make the charges add up to zero' });
        return num(`${ionText(x.cat)} and ${ionText(x.an)} make ${formula(x.cat, x.an)}. How many ${x.cat.s} ions are in one formula unit?`, a, { hint: 'Read the small number after the symbol' });
      }
      if (stage === 2) return choice(`${ionText(x.cat)} and ${ionText(x.an)}: what is the formula?`, formula(x.cat, x.an), fakeFormulae(x.cat, x.an), { hint: 'The charges must add up to zero' });
      const kinds = [
        () => choice(`What is the formula of ${x.name}?`, formula(x.cat, x.an), fakeFormulae(x.cat, x.an), { why: `${ionText(x.cat)} × ${a} and ${ionText(x.an)} × ${b}: ${formula(x.cat, x.an)}.` }),
        () => num(`How many ions are in one formula unit of ${x.name}, ${formula(x.cat, x.an)}?`, a + b, { why: `${a} ${ionText(x.cat)} and ${b} ${ionText(x.an)}: ${a + b} ions.` }),
        () => { const others = all.filter(o => o !== x).map(o => o.name); return choice(`Which compound is ${formula(x.cat, x.an)}?`, x.name, others.filter(n => n.split(' ')[1] === x.an.name || n.split(' ')[0] === x.cat.name), { why: `${formula(x.cat, x.an)} is ${ionText(x.cat)} with ${ionText(x.an)}.` }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 8000 } : {});
    }
  },
  {
    id: 'lattice', zone: 'ionic', name: 'The ionic bond and the lattice',
    idea: 'A metal atom gives electrons to a non-metal atom. The ions that form attract each other strongly, in every direction, in a giant lattice.',
    points: [
      'The ionic bond is the electrostatic attraction between oppositely charged ions.',
      'In a dot-and-cross diagram the metal\'s electrons are crosses and the non-metal\'s are dots: [Na]⁺ [Cl]⁻, each with a full outer shell.',
      'The ions sit in a giant lattice, so ionic compounds have high melting points: sodium chloride melts at 801 °C.',
      'They conduct electricity only when molten or dissolved in water, because then the ions can move.'],
    pic: { t: 'scene', s: 'lattice3' }, cap: 'Solid, molten or dissolved: does the bulb light?',
    make(stage) {
      const [za, zb] = pick(TRANSFER), t = transferOf(za, zb), name = tName(za, zb);
      if (stage === 1) {
        return pick([
          () => num(`${BY(za).n} forms ${ionText(t.cat)}. How many electrons does each ${nm(BY(za))} atom give away?`, t.cat.c, { pic: { t: 'transfer', a: za, b: zb } }),
          () => choice('An ionic bond is the attraction between…', 'oppositely charged ions', ['two shared electrons', 'two metal atoms', 'molecules'])
        ])();
      }
      if (stage === 2) return num(`In ${name} (${t.f}), how many electrons move from ${nm(BY(za))} to ${nm(BY(zb))} in one formula unit?`, t.moved,
        { pic: { t: 'transfer', a: za, b: zb }, hint: `${t.nc} × ${t.cat.c} = ?` });
      const kinds = [
        () => num(`How many electrons are transferred when ${name}, ${t.f}, forms?`, t.moved, { pic: { t: 'transfer', a: za, b: zb }, why: `${t.nc} ${nm(BY(za))} atom${t.nc > 1 ? 's' : ''} each give ${t.cat.c}: ${t.moved}.` }),
        () => choice('Does solid sodium chloride conduct electricity?', 'No: its ions cannot move', ['Yes: it has ions', 'Yes: it has free electrons', 'Only when cold']),
        () => choice('Does molten sodium chloride conduct electricity?', 'Yes: its ions can move', ['No: it has no ions', 'No: ionic compounds never conduct', 'Only when solid']),
        () => choice('Why does magnesium oxide have a very high melting point?', 'Strong attraction between ions in every direction', ['Weak forces between molecules', 'It has free electrons', 'Its atoms share electrons']),
        () => { const m = pick([3, 11, 19, 12, 20, 13]), n = pick([9, 17, 8, 16]), nm2 = pick([[6, 8], [1, 8], [6, 1], [7, 1], [16, 8]]);
          return choice('Which pair of elements forms an ionic compound?', `${BY(m).n} and ${nm(BY(n))}`, [`${BY(nm2[0]).n} and ${nm(BY(nm2[1]))}`, `${BY(6).n} and ${nm(BY(1))}`, `${BY(7).n} and ${nm(BY(8))}`, 'Copper and zinc'],
            { why: 'A metal with a non-metal: electrons move from one to the other.' }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 7000 } : {});
    }
  },
  /* ================= Zone 6: Covalent bonding ================= */
  {
    id: 'sharing', zone: 'covalent', name: 'Sharing electrons',
    idea: 'Non-metal atoms share pairs of electrons. Each shared pair is one covalent bond.',
    points: [
      'A single bond shares 2 electrons, a double bond 4 and a triple bond 6.',
      'Each atom shares enough to fill its outer shell: H needs 1 more, so it makes 1 bond. C makes 4, N 3, O 2, and the halogens 1.',
      'For non-metals in groups 14 to 17: bonds = 8 − outer electrons.',
      'Covalent bonds join non-metal atoms into molecules such as H₂, Cl₂, O₂ and N₂.'],
    pic: { t: 'dc', m: 'Cl2' }, cap: 'Chlorine: one shared pair, a single bond',
    make(stage) {
      const s = pick(Object.keys(BONDS));
      if (stage === 1) {
        const o = rnd(1, 3);
        return pick([
          () => num(`How many electrons are shared in ${BONDWORD[o]}?`, o * 2),
          () => choice('Covalent bonds usually form between…', 'non-metal atoms', ['metal atoms', 'a metal and a non-metal', 'noble gas atoms'])
        ])();
      }
      if (stage === 2) return num(`${SYMNAME[s][0].toUpperCase() + SYMNAME[s].slice(1)} has ${OUTER[s]} outer electron${OUTER[s] > 1 ? 's' : ''}. How many covalent bonds does it usually form?`, BONDS[s], { hint: s === 'H' ? 'Hydrogen needs 2 in its only shell' : `8 − ${OUTER[s]} = ?` });
      const m = pick(['H2', 'Cl2', 'O2', 'N2', 'HCl']), M = MOLS[m], o = M.out[0][1];
      const kinds = [
        () => num(`How many covalent bonds does ${SYMNAME[s]} usually form?`, BONDS[s], { why: s === 'H' ? 'Hydrogen shares one pair to fill its first shell.' : `${OUTER[s]} outer electrons: it needs ${BONDS[s]} more to make 8.` }),
        () => choice(`What kind of bond holds a ${M.name} molecule, ${M.f}, together?`, BONDWORD[o].replace(/^a /, 'A '), ['A single bond', 'A double bond', 'A triple bond', 'An ionic bond'], { pic: { t: 'dc', m }, why: `${M.f}: ${o} shared pair${o > 1 ? 's' : ''}.` }),
        () => choice('Which pair of elements forms a covalent compound?', pick(['Carbon and hydrogen', 'Nitrogen and hydrogen', 'Sulfur and oxygen', 'Hydrogen and chlorine']), ['Sodium and chlorine', 'Magnesium and oxygen', 'Calcium and fluorine', 'Potassium and bromine'], { why: 'Two non-metals share electrons.' })
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 6000 } : {});
    }
  },
  {
    id: 'molecules', zone: 'covalent', name: 'Dot-and-cross molecules',
    idea: 'A dot-and-cross diagram shows the outer shells. Shared pairs sit where the circles overlap; the other pairs are lone pairs.',
    points: [
      'Water: oxygen shares one pair with each hydrogen and keeps two lone pairs.',
      'Ammonia, NH₃: three shared pairs and one lone pair on nitrogen. Methane, CH₄: four shared pairs and no lone pair.',
      'Carbon dioxide, O=C=O: two double bonds. Each oxygen keeps two lone pairs.',
      'Check: every atom except hydrogen ends with 8 electrons in its outer shell; hydrogen ends with 2.'],
    pic: { t: 'dc', m: 'H2O' }, cap: 'Water: two shared pairs, two lone pairs on oxygen',
    make(stage) {
      const m = pick(Object.keys(MOLS)), M = MOLS[m], c = molCounts(m);
      if (stage === 1) {
        return pick([
          () => num(`In a water molecule, H₂O, how many lone pairs does oxygen have?`, 2, { pic: { t: 'dc', m: 'H2O' } }),
          () => num(`In methane, CH₄, how many pairs of electrons are shared?`, 4, { pic: { t: 'dc', m: 'CH4' } }),
          () => num(`In a dot-and-cross diagram of ammonia, NH₃, how many electrons does nitrogen have in its outer shell?`, 8, { pic: { t: 'dc', m: 'NH3' } })
        ])();
      }
      if (stage === 2) return num(`${M.name[0].toUpperCase() + M.name.slice(1)}, ${M.f}: how many pairs of electrons are shared?`, c.shared, { pic: { t: 'dc', m }, hint: 'Count the pairs where the circles overlap' });
      const kinds = [
        () => num(`How many lone pairs are there in a molecule of ${M.name}, ${M.f}, in all?`, c.lone, { pic: { t: 'dc', m }, why: `${M.f}: ${c.shared} shared pair${c.shared > 1 ? 's' : ''} and ${c.lone} lone pair${c.lone === 1 ? '' : 's'}.` }),
        () => num(`How many electrons are shared in a molecule of ${M.name}, ${M.f}?`, c.electrons, { pic: { t: 'dc', m }, why: `${c.shared} shared pairs × 2.` }),
        () => { const pairs = [['nitrogen', 'hydrogen', 'NH₃'], ['carbon', 'hydrogen', 'CH₄'], ['oxygen', 'hydrogen', 'H₂O'], ['hydrogen', 'chlorine', 'HCl'], ['carbon', 'oxygen', 'CO₂']], p = pick(pairs);
          return choice(`${p[0][0].toUpperCase() + p[0].slice(1)} and ${p[1]} form a simple molecule. What is its formula?`, p[2], ['NH₃', 'NH₄', 'CH₄', 'CH₂', 'H₂O', 'HO₂', 'HCl', 'HCl₂', 'CO₂', 'CO₃', 'N₃H'].filter(f => f !== p[2] && f[0] === p[2][0]).concat(['NH₂', 'CH₃', 'H₂O₂'].filter(f => f !== p[2])),
            { why: 'Each atom makes its usual number of bonds: C 4, N 3, O 2, H and Cl 1.' }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 7000 } : {});
    }
  },
  {
    id: 'structures', zone: 'covalent', name: 'Simple molecules and giant structures',
    idea: 'In a simple molecular substance, weak forces hold the molecules together. In a giant covalent structure, every atom is held by strong bonds.',
    points: [
      'Simple molecules (water, methane, carbon dioxide): low melting and boiling points, because only the weak forces between molecules break. They do not conduct.',
      'Giant covalent structures (diamond, graphite, silicon dioxide): very high melting points, because many strong covalent bonds must break.',
      'Diamond: each carbon makes 4 bonds, so it is very hard. Graphite: each carbon makes 3, in layers that slide, and the fourth electron is free, so it conducts.',
      'Compare: giant ionic lattices (sodium chloride) and giant metallic lattices (copper), where the outer electrons are free to move.'],
    pic: { t: 'dc', m: 'CH4' }, cap: 'Methane: a simple molecule',
    make(stage) {
      if (stage === 1) {
        return pick([
          () => choice('In a simple molecular substance, what breaks when it melts?', 'The weak forces between molecules', ['The covalent bonds', 'The ionic bonds', 'The nuclei']),
          () => choice('Which has a giant covalent structure?', pick(['Diamond', 'Graphite', 'Silicon dioxide']), ['Water', 'Methane', 'Carbon dioxide', 'Oxygen'])
        ])();
      }
      const [s, k] = pick(STRUCT);
      if (stage === 2) return choice(`What kind of structure does ${s} have?`, k, KINDS, { why: `${s[0].toUpperCase() + s.slice(1)}: ${k}.` });
      const kinds = [
        () => choice(`What kind of structure does ${s} have?`, k, KINDS, { why: `${s[0].toUpperCase() + s.slice(1)}: ${k}.` }),
        () => { const f = pick(FACTS); return choice(f[0], f[1], f[2]); },
        () => { const a = pick(STRUCT.filter(x => x[1] === 'simple molecular')), b = pick(STRUCT.filter(x => x[1] !== 'simple molecular' && x[1] !== 'giant metallic'));
          return choice(`Which has the higher melting point: ${a[0]} or ${b[0]}?`, b[0][0].toUpperCase() + b[0].slice(1), [a[0][0].toUpperCase() + a[0].slice(1)], { why: `${b[0][0].toUpperCase() + b[0].slice(1)} is ${b[1]}; ${a[0]} is ${a[1]}.` }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 7000 } : {});
    }
  }
];
