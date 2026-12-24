/* Lessons for zones 7–8 (elements-v4): Formulae and equations, The mole. No DOM.
   Same shape as lessons.js. Number answers that need a decimal point carry dec: true (the keypad then shows "."),
   with tol, the rounding allowed. Every prompt names what it asks about (it must read right on a worksheet). */
import { pick, rnd, shuffle } from './core.js';

function choice(prompt, answer, others, extra) {
  const seen = new Set([answer]), list = [answer];
  shuffle(others).forEach(o => { if (!seen.has(o) && list.length < 4) { seen.add(o); list.push(o); } });
  return Object.assign({ kind: 'choice', prompt, answer, choices: shuffle(list) }, extra || {});
}
const num = (prompt, answer, extra) => Object.assign({ kind: 'num', prompt, answer }, extra || {});
const dec = (prompt, answer, extra) => num(prompt, round(answer), Object.assign({ dec: true, tol: 0.011 }, extra || {}));
export const round = x => Math.round(x * 1000) / 1000;
const show = x => String(round(x));

/* ---------- formulae: atoms counted from the written formula, brackets included ---------- */
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const subNum = (s, i) => { let n = ''; while (i < s.length && SUBS.includes(s[i])) n += SUBS.indexOf(s[i++]); return [n ? +n : 1, i]; };
export function atomsOf(f) {
  const stack = [{}];
  for (let i = 0; i < f.length;) {
    const ch = f[i];
    if (ch === '(') { stack.push({}); i++; }
    else if (ch === ')') { const [n, j] = subNum(f, i + 1), inner = stack.pop(), top = stack[stack.length - 1]; Object.entries(inner).forEach(([k, v]) => { top[k] = (top[k] || 0) + v * n; }); i = j; }
    else if (/[A-Z]/.test(ch)) {
      let sym = ch; i++;
      if (i < f.length && /[a-z]/.test(f[i])) sym += f[i++];
      const [n, j] = subNum(f, i), top = stack[stack.length - 1]; top[sym] = (top[sym] || 0) + n; i = j;
    } else i++;
  }
  return stack[0];
}
export const atomTotal = f => Object.values(atomsOf(f)).reduce((a, b) => a + b, 0);
/* relative atomic masses as school books give them (Cambridge and the Vietnamese books both use Cl = 35.5) */
export const AR = { H: 1, C: 12, N: 14, O: 16, F: 19, Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, K: 39, Ca: 40, Fe: 56, Cu: 64, Zn: 65, Br: 80, Ag: 108, I: 127 };
export const mr = f => round(Object.entries(atomsOf(f)).reduce((t, [k, v]) => t + AR[k] * v, 0));
const ELNAME = { H: 'hydrogen', C: 'carbon', N: 'nitrogen', O: 'oxygen', Na: 'sodium', Mg: 'magnesium', Al: 'aluminium', S: 'sulfur', Cl: 'chlorine', K: 'potassium', Ca: 'calcium', Fe: 'iron', Cu: 'copper', Zn: 'zinc' };
export const FORMULAE = [
  ['H₂O', 'water'], ['CO₂', 'carbon dioxide'], ['NH₃', 'ammonia'], ['CH₄', 'methane'], ['NaCl', 'sodium chloride'], ['MgO', 'magnesium oxide'],
  ['CaCO₃', 'calcium carbonate'], ['H₂SO₄', 'sulfuric acid'], ['HNO₃', 'nitric acid'], ['NaOH', 'sodium hydroxide'], ['Ca(OH)₂', 'calcium hydroxide'],
  ['Mg(NO₃)₂', 'magnesium nitrate'], ['Al₂(SO₄)₃', 'aluminium sulfate'], ['(NH₄)₂SO₄', 'ammonium sulfate'], ['C₆H₁₂O₆', 'glucose'], ['C₂H₅OH', 'ethanol'],
  ['CH₃COOH', 'ethanoic acid'], ['NaHCO₃', 'sodium hydrogencarbonate'], ['CuSO₄', 'copper(II) sulfate'], ['Fe₂O₃', 'iron(III) oxide'], ['CO(NH₂)₂', 'urea'],
  ['C₃H₈', 'propane'], ['Al₂O₃', 'aluminium oxide'], ['MgCl₂', 'magnesium chloride'], ['KCl', 'potassium chloride'], ['ZnO', 'zinc oxide'], ['Na₂CO₃', 'sodium carbonate'], ['HCl', 'hydrogen chloride']
].map(([f, name]) => ({ f, name }));

/* ---------- equations: [coefficient, formula] on each side; the tests check every one balances ---------- */
export const EQUATIONS = [
  [[[2, 'H₂'], [1, 'O₂']], [[2, 'H₂O']]],
  [[[1, 'N₂'], [3, 'H₂']], [[2, 'NH₃']]],
  [[[1, 'CH₄'], [2, 'O₂']], [[1, 'CO₂'], [2, 'H₂O']]],
  [[[2, 'Mg'], [1, 'O₂']], [[2, 'MgO']]],
  [[[4, 'Na'], [1, 'O₂']], [[2, 'Na₂O']]],
  [[[2, 'Na'], [1, 'Cl₂']], [[2, 'NaCl']]],
  [[[4, 'Al'], [3, 'O₂']], [[2, 'Al₂O₃']]],
  [[[1, 'CaCO₃']], [[1, 'CaO'], [1, 'CO₂']]],
  [[[1, 'Zn'], [2, 'HCl']], [[1, 'ZnCl₂'], [1, 'H₂']]],
  [[[1, 'Mg'], [2, 'HCl']], [[1, 'MgCl₂'], [1, 'H₂']]],
  [[[2, 'NaOH'], [1, 'H₂SO₄']], [[1, 'Na₂SO₄'], [2, 'H₂O']]],
  [[[1, 'C₃H₈'], [5, 'O₂']], [[3, 'CO₂'], [4, 'H₂O']]],
  [[[6, 'CO₂'], [6, 'H₂O']], [[1, 'C₆H₁₂O₆'], [6, 'O₂']]],
  [[[1, 'Fe₂O₃'], [3, 'CO']], [[2, 'Fe'], [3, 'CO₂']]],
  [[[2, 'NH₃'], [1, 'CO₂']], [[1, 'CO(NH₂)₂'], [1, 'H₂O']]],
  [[[1, 'Ca(OH)₂'], [1, 'CO₂']], [[1, 'CaCO₃'], [1, 'H₂O']]],
  [[[2, 'H₂O₂']], [[2, 'H₂O'], [1, 'O₂']]],
  [[[1, 'C₂H₅OH'], [3, 'O₂']], [[2, 'CO₂'], [3, 'H₂O']]],
  [[[1, 'C₆H₁₂O₆'], [6, 'O₂']], [[6, 'CO₂'], [6, 'H₂O']]],
  [[[2, 'Cu'], [1, 'O₂']], [[2, 'CuO']]]
];
const term = ([c, f]) => (c === 1 ? '' : c) + f;
export const eqText = (e, gap) => e.map((side, s) => side.map((t, i) => (gap && gap[0] === s && gap[1] === i ? '?' + t[1] : term(t))).join(' + ')).join(' → ');
export function sideAtoms(side) { const out = {}; side.forEach(([c, f]) => Object.entries(atomsOf(f)).forEach(([k, v]) => { out[k] = (out[k] || 0) + c * v; })); return out; }
function fakeEq(e) {
  const out = new Set(), right = eqText(e);
  for (let k = 0; k < 12 && out.size < 5; k++) {
    const f = e.map(side => side.map(t => t.slice())), s = rnd(0, 1), i = rnd(0, f[s].length - 1);
    f[s][i][0] = Math.max(1, f[s][i][0] + pick([-1, 1, 2]));
    const t = eqText(f); if (t !== right) out.add(t);
  }
  out.add(e.map(side => side.map(t => t[1]).join(' + ')).join(' → '));   /* no coefficients at all */
  out.delete(right);
  return [...out];
}

/* ---------- moles ---------- */
const NS = [0.1, 0.2, 0.25, 0.5, 1, 1.5, 2, 3, 4];
const sci = x => { const e = Math.floor(Math.log10(x)), m = round(x / 10 ** e); return `${m} × 10${String(e).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('')}`; };
/* reacting masses: equation index, reactant formula, product formula (all with whole-number Mr) */
const REACT = [[3, 'Mg', 'MgO'], [7, 'CaCO₃', 'CaO'], [7, 'CaCO₃', 'CO₂'], [0, 'H₂', 'H₂O'], [2, 'CH₄', 'CO₂'], [2, 'CH₄', 'H₂O'], [8, 'Zn', 'H₂'], [6, 'Al', 'Al₂O₃'],
  [13, 'Fe₂O₃', 'Fe'], [12, 'CO₂', 'C₆H₁₂O₆'], [11, 'C₃H₈', 'CO₂'], [1, 'N₂', 'NH₃'], [14, 'NH₃', 'CO(NH₂)₂']];
const coefOf = (e, f) => { for (const side of e) for (const [c, g] of side) if (g === f) return c; return 0; };
const nameOf = f => (FORMULAE.find(x => x.f === f) || { name: ELNAME[f] || ELNAME[f.replace(/₂$/, '')] || f }).name;
/* the two molar volumes, side by side: Cambridge IGCSE and the Vietnamese GDPT 2018 books */
export const MOLAR = { cam: { v: 24, unit: 'dm³', where: 'at room temperature and pressure (Cambridge: 24 dm³ per mole)' }, vn: { v: 24.79, unit: 'L', where: 'at standard conditions, 25 °C and 1 bar (Vietnamese books: 24.79 L per mole)' } };
const GAS = [['O₂', 'oxygen'], ['CO₂', 'carbon dioxide'], ['H₂', 'hydrogen'], ['N₂', 'nitrogen'], ['NH₃', 'ammonia'], ['CH₄', 'methane']];

export const ZONES_R4 = [
  { id: 'equations', name: 'Formulae and equations', vi: 'Công thức và phương trình hoá học', lessons: ['counting', 'balancing', 'mr'] },
  { id: 'moles', name: 'The mole', vi: 'Mol', lessons: ['amount', 'reacting', 'gases'] }
];
export const LESSONS_R4 = [
  /* ================= Zone 7: Formulae and equations ================= */
  {
    id: 'counting', zone: 'equations', name: 'Counting atoms in a formula',
    idea: 'A formula tells you which atoms are in a substance and how many of each. A small number counts the atom just before it.',
    points: [
      'H₂O: 2 hydrogen atoms and 1 oxygen atom, 3 atoms in all. A symbol with no small number counts once.',
      'A small number after a bracket counts everything inside: Ca(OH)₂ has 1 Ca, 2 O and 2 H.',
      'A big number in front counts whole molecules: 3H₂O is 6 hydrogen atoms and 3 oxygen atoms.',
      'Count the elements by their symbols: CaCO₃ has 3 elements and 5 atoms.'],
    pic: { t: 'formula', f: 'Ca(OH)₂' }, cap: 'Ca(OH)₂: 1 Ca, 2 O and 2 H, 5 atoms in all',
    make(stage) {
      const x = pick(stage <= 2 ? FORMULAE.filter(o => !o.f.includes('(')) : FORMULAE), a = atomsOf(x.f), syms = Object.keys(a), s = pick(syms);
      if (stage === 1) return pick([
        () => num(`How many atoms are in one molecule of ${x.f === 'H₂O' ? 'water' : 'carbon dioxide'}, ${x.f === 'H₂O' ? 'H₂O' : 'CO₂'}?`, 3),
        () => num(`How many oxygen atoms are in 3H₂O?`, 3, { hint: 'The big number counts whole molecules' }),
        () => num(`How many hydrogen atoms are in Ca(OH)₂?`, 2, { hint: 'The 2 after the bracket counts O and H' })
      ])();
      if (stage === 2) return num(`How many ${ELNAME[s] || s} atoms are in ${x.f} (${x.name})?`, a[s], { hint: 'Read the small number after the symbol' });
      const kinds = [
        () => num(`How many atoms are there in all in ${x.f} (${x.name})?`, atomTotal(x.f), { why: syms.map(k => `${a[k]} ${k}`).join(' + ') + ` = ${atomTotal(x.f)}.` }),
        () => num(`How many ${ELNAME[s] || s} atoms are in ${x.f} (${x.name})?`, a[s], { why: `${x.f}: ${syms.map(k => `${a[k]} ${k}`).join(', ')}.` }),
        () => num(`How many different elements are in ${x.f} (${x.name})?`, syms.length, { why: `${syms.join(', ')}.` }),
        () => { const k = rnd(2, 4); return num(`How many ${ELNAME[s] || s} atoms are in ${k}${x.f}?`, k * a[s], { why: `${k} × ${a[s]} = ${k * a[s]}.` }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 7000 } : {});
    }
  },
  {
    id: 'balancing', zone: 'equations', name: 'Balancing equations',
    idea: 'Atoms are not made or destroyed in a reaction, so each side of an equation has the same number of each atom. You balance it with numbers in front.',
    points: [
      'Hydrogen burns: H₂ + O₂ → H₂O has 2 O on the left but 1 on the right. 2H₂ + O₂ → 2H₂O balances: 4 H and 2 O each side.',
      'Change only the big numbers in front (the coefficients). Never change the small numbers: that would make a different substance.',
      'A coefficient of 1 is not written.',
      'State symbols: (s) solid, (l) liquid, (g) gas, (aq) dissolved in water.'],
    pic: { t: 'balance', e: 0 }, cap: '2H₂ + O₂ → 2H₂O: 4 H and 2 O on each side',
    make(stage) {
      const e = pick(EQUATIONS), all = Object.keys(sideAtoms(e[0])), s = pick(all), L = sideAtoms(e[0])[s];
      if (stage === 1) return pick([
        () => num(`In 2H₂ + O₂ → 2H₂O, how many hydrogen atoms are on each side?`, 4),
        () => choice('What does (aq) mean after a formula?', 'Dissolved in water', ['A liquid', 'A gas', 'A solid']),
        () => choice('To balance an equation, which numbers may you change?', 'Only the numbers in front', ['Only the small numbers', 'Both', 'Neither'])
      ])();
      if (stage === 2) {
        const side = rnd(0, 1), i = rnd(0, e[side].length - 1);
        if (e[side][i][0] === 1 && e.flat().some(t => t[0] > 1)) {
          const cands = []; e.forEach((sd, si) => sd.forEach((t, ti) => { if (t[0] > 1) cands.push([si, ti]); }));
          const [si, ti] = pick(cands);
          return num(`Balance it: ${eqText(e, [si, ti])}. What number goes in place of the question mark?`, e[si][ti][0], { hint: 'Count each atom on both sides' });
        }
        return num(`Balance it: ${eqText(e, [side, i])}. What number goes in place of the question mark?`, e[side][i][0], { hint: 'Count each atom on both sides (1 is a possible answer)' });
      }
      const kinds = [
        () => choice(`Which equation is balanced?`, eqText(e), fakeEq(e), { why: `${eqText(e)}: the same atoms on each side.` }),
        () => num(`In ${eqText(e)}, how many ${ELNAME[s] || s} atoms are on the left-hand side?`, L, { why: `${L} ${s} on each side.` }),
        () => { const cands = []; e.forEach((sd, si) => sd.forEach((t, ti) => cands.push([si, ti]))); const [si, ti] = pick(cands);
          return num(`Balance it: ${eqText(e, [si, ti])}. What number goes in place of the question mark?`, e[si][ti][0], { why: `${eqText(e)}.` }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 9000 } : {});
    }
  },
  {
    id: 'mr', zone: 'equations', name: 'Relative formula mass',
    idea: 'Add up the relative atomic masses of all the atoms in the formula. The total is the relative formula mass, Mr.',
    points: [
      'Use the Ar values from the table: H 1, C 12, N 14, O 16, Na 23, Mg 24, Cl 35.5, Ca 40.',
      'H₂O: 2 × 1 + 16 = 18. CO₂: 12 + 2 × 16 = 44.',
      'Brackets first: Ca(OH)₂ = 40 + 2 × (16 + 1) = 74.',
      'Mr has no unit. The mass of one mole has the same number in grams: water is 18 g/mol.'],
    pic: { t: 'formula', f: 'Ca(OH)₂', mr: true }, cap: 'Ca(OH)₂: 40 + 2 × (16 + 1) = 74',
    make(stage) {
      const x = pick(stage <= 2 ? FORMULAE.filter(o => !o.f.includes('(') && atomTotal(o.f) <= 6) : FORMULAE);
      const used = Object.keys(atomsOf(x.f)).map(k => `${k} ${AR[k]}`).join(', ');
      if (stage === 1) { const k = pick(['H', 'C', 'N', 'O', 'Na', 'Mg', 'Ca']); return num(`What is the relative atomic mass (Ar) of ${ELNAME[k]} in school tables?`, AR[k]); }
      if (stage === 2) {
        const a = atomsOf(x.f), parts = Object.entries(a).map(([k, v]) => (v > 1 ? `${v} × ${AR[k]}` : `${AR[k]}`)).join(' + ');
        return (Number.isInteger(mr(x.f)) ? num : dec)(`Work out the Mr of ${x.f} (${x.name}): ${parts} = ?`, mr(x.f), { hint: 'Multiply first, then add' });
      }
      return (Number.isInteger(mr(x.f)) ? num : dec)(stage === 3 ? `What is the relative formula mass (Mr) of ${x.name}, ${x.f}? (Ar: ${used})` : `Mr of ${x.f}? (${used})`, mr(x.f),
        { target: stage === 4 ? 12000 : 0, why: `${x.f}: ${Object.entries(atomsOf(x.f)).map(([k, v]) => `${v} × ${AR[k]}`).join(' + ')} = ${show(mr(x.f))}.` });
    }
  },
  /* ================= Zone 8: The mole ================= */
  {
    id: 'amount', zone: 'moles', name: 'Moles, mass and Mr',
    idea: 'A mole is a fixed number of particles, 6.02 × 10²³. The mass of one mole in grams is the Mr: moles = mass ÷ Mr.',
    points: [
      'n = m ÷ M: n is the amount in moles, m the mass in grams, M the molar mass in g/mol (the same number as Mr).',
      '36 g of water (Mr 18) is 36 ÷ 18 = 2 mol.',
      'Turn it round for the mass: m = n × M. 0.5 mol of CO₂ (Mr 44) is 22 g.',
      'One mole of any substance has 6.02 × 10²³ particles, the Avogadro constant.'],
    pic: { t: 'triangle' }, cap: 'Cover what you want: n = m ÷ M and m = n × M',
    make(stage) {
      const x = pick(FORMULAE.filter(o => Number.isInteger(mr(o.f)))), M = mr(x.f), n = pick(NS), m = round(n * M);
      if (stage === 1) return pick([
        () => num(`What is the mass of 1 mole of water, H₂O (Mr 18), in grams?`, 18),
        () => choice('How many particles are in one mole?', '6.02 × 10²³', ['6.02 × 10²²', '1.66 × 10²⁴', '100']),
        () => choice('Which is the formula for the number of moles?', 'n = m ÷ M', ['n = M ÷ m', 'n = m × M', 'n = m + M'])
      ])();
      if (stage === 2) return dec(`${x.name[0].toUpperCase() + x.name.slice(1)}, ${x.f}, has Mr ${M}. How many moles are in ${show(m)} g? (${show(m)} ÷ ${M})`, n, { hint: 'n = m ÷ M' });
      const kinds = [
        () => dec(`How many moles are in ${show(m)} g of ${x.name}, ${x.f} (Mr ${M})?`, n, { why: `${show(m)} ÷ ${M} = ${show(n)} mol.` }),
        () => dec(`What is the mass of ${show(n)} mol of ${x.name}, ${x.f} (Mr ${M}), in grams?`, m, { why: `${show(n)} × ${M} = ${show(m)} g.` }),
        () => { const k = pick([0.5, 1, 2, 3]); return choice(`How many molecules are in ${k} mol of ${x.name}?`, sci(k * 6.02e23), [sci(k * 6.02e22), sci(k * 6.02e24), sci((k + 1) * 6.02e23), sci(6.02e23 / k)], { why: `${k} × 6.02 × 10²³.` }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 12000 } : {});
    }
  },
  {
    id: 'reacting', zone: 'moles', name: 'Reacting masses',
    idea: 'The numbers in front in a balanced equation give the ratio of moles. Turn mass into moles, use the ratio, then turn moles back into mass.',
    points: [
      '2Mg + O₂ → 2MgO: 2 mol of Mg make 2 mol of MgO, a ratio of 1 : 1.',
      'Mass of MgO from 12 g of Mg: 12 ÷ 24 = 0.5 mol Mg, so 0.5 mol MgO, so 0.5 × 40 = 20 g.',
      'CaCO₃ → CaO + CO₂: 100 g of calcium carbonate gives 56 g of lime and 44 g of carbon dioxide. Mass is conserved: 100 = 56 + 44.',
      'Three steps: moles of what you know, the ratio, mass of what you want.'],
    pic: { t: 'steps' }, cap: 'Mass to moles, the ratio, moles to mass',
    make(stage) {
      const [ei, a, b] = pick(REACT), e = EQUATIONS[ei], ca = coefOf(e, a), cb = coefOf(e, b), Ma = mr(a), Mb = mr(b);
      const k = pick([0.1, 0.2, 0.5, 1]), na = round(k * ca), nb = round(k * cb);
      if (stage === 1) return dec(`In ${eqText(e)}, how many moles of ${b} form from ${ca} mol of ${a}?`, cb, { hint: 'Read the numbers in front' });
      if (stage === 2) return dec(`In ${eqText(e)}, how many moles of ${b} form from ${show(na)} mol of ${a}?`, nb, { hint: `${show(na)} × ${cb} ÷ ${ca} = ?` });
      const ma = round(na * Ma), mb = round(nb * Mb);
      return dec(stage === 3 ? `${eqText(e)}. What mass of ${b} (Mr ${Mb}) forms from ${show(ma)} g of ${a} (Mr ${Ma})?` : `${eqText(e)}: grams of ${b} (Mr ${Mb}) from ${show(ma)} g of ${a} (Mr ${Ma})?`, mb,
        { target: stage === 4 ? 20000 : 0, why: `${show(ma)} ÷ ${Ma} = ${show(na)} mol ${a}; × ${cb}/${ca} = ${show(nb)} mol ${b}; × ${Mb} = ${show(mb)} g.` });
    }
  },
  {
    id: 'gases', zone: 'moles', name: 'Gas volumes',
    idea: 'One mole of any gas takes up the same volume at the same temperature and pressure. Cambridge uses 24 dm³ at room temperature and pressure; the Vietnamese books use 24.79 L at 25 °C and 1 bar.',
    points: [
      'Volume = moles × molar volume. 0.5 mol of oxygen: 0.5 × 24 = 12 dm³ (Cambridge).',
      'Moles = volume ÷ molar volume. 49.58 L at 25 °C and 1 bar: 49.58 ÷ 24.79 = 2 mol (Vietnamese books).',
      '1 dm³ is the same as 1 litre, 1000 cm³.',
      'Each question says which value to use. They differ because they are measured at slightly different conditions.'],
    pic: { t: 'molar' }, cap: 'One mole of any gas: 24 dm³ (Cambridge) or 24.79 L (Vietnamese books)',
    make(stage) {
      const std = pick(['cam', 'vn']), V = MOLAR[std], [gf, gn] = pick(GAS), n = pick(NS), vol = round(n * V.v);
      if (stage === 1) return pick([
        () => num('What volume does 1 mole of a gas take up at room temperature and pressure, in dm³ (Cambridge)?', 24),
        () => dec('What volume does 1 mole of a gas take up at 25 °C and 1 bar, in litres (Vietnamese books)?', 24.79),
        () => num('How many cm³ are in 1 dm³?', 1000)
      ])();
      if (stage === 2) return dec(`What volume does ${show(n)} mol of ${gn} take up ${V.where}? (${show(n)} × ${V.v}, in ${V.unit})`, vol, { hint: 'Volume = moles × molar volume' });
      const kinds = [
        () => dec(`What volume, in ${V.unit}, does ${show(n)} mol of ${gn} (${gf}) take up ${V.where}?`, vol, { why: `${show(n)} × ${V.v} = ${show(vol)} ${V.unit}.` }),
        () => dec(`How many moles of ${gn} are in ${show(vol)} ${V.unit} ${V.where}?`, n, { why: `${show(vol)} ÷ ${V.v} = ${show(n)} mol.` }),
        () => { const m = pick([5, 10, 20, 25, 50]), nn = round(m / 100), vv = round(nn * V.v);
          return dec(`CaCO₃ → CaO + CO₂. What volume of carbon dioxide, in ${V.unit}, comes from ${m} g of calcium carbonate (Mr 100) ${V.where}?`, vv, { why: `${m} ÷ 100 = ${show(nn)} mol; × ${V.v} = ${show(vv)} ${V.unit}.` }); }
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 15000 } : {});
    }
  }
];
