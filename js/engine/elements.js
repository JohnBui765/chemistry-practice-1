/* The 118 elements (data/elements.json, built by src/make_elements.py from PubChem) and what the app works out from them. No DOM. */

export let EL = [];            /* in order of atomic number; EL[z - 1] */
export let META = {};
export const BY = z => EL[z - 1];
const SYM = {};
export const bySymbol = s => SYM[String(s).toLowerCase()];

export const CATS = [
  ['alkali', 'Alkali metals', 'Alkali metal', 'kim loại kiềm'],
  ['alkaline', 'Alkaline earth metals', 'Alkaline earth metal', 'kim loại kiềm thổ'],
  ['transition', 'Transition metals', 'Transition metal', 'kim loại chuyển tiếp'],
  ['post', 'Post-transition metals', 'Post-transition metal', 'kim loại sau chuyển tiếp'],
  ['metalloid', 'Metalloids', 'Metalloid', 'bán kim loại'],
  ['nonmetal', 'Other non-metals', 'Non-metal', 'phi kim'],
  ['halogen', 'Halogens', 'Halogen', 'halogen'],
  ['noble', 'Noble gases', 'Noble gas', 'khí hiếm'],
  ['lanthanide', 'Lanthanides', 'Lanthanide', 'họ lantan'],
  ['actinide', 'Actinides', 'Actinide', 'họ actini']
];
export const CAT = Object.fromEntries(CATS.map(([id, en, one, vi]) => [id, { id, en, one, vi }]));
export const METALS = ['alkali', 'alkaline', 'transition', 'post', 'lanthanide', 'actinide'];
export const kindOf = e => (METALS.includes(e.cat) ? 'metal' : e.cat === 'metalloid' ? 'metalloid' : 'non-metal');
export const NOBLE = [2, 10, 18, 36, 54, 86, 118];

export async function loadElements(url) {
  const r = await fetch(url || 'data/elements.json');
  if (!r.ok) throw new Error('Could not load the elements (' + r.status + ')');
  const d = await r.json();
  setElements(d);
}
export function setElements(d) {
  EL = d.el; META = d.meta || {};
  EL.forEach(e => { SYM[e.s.toLowerCase()] = e; });
}

/* ---------- names: what a student may type ---------- */
export const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z]/g, '');
/* the element a typed answer names: its symbol (case kept loose), English name or another spelling, or the Vietnamese name */
export function matchName(typed) {
  const raw = String(typed).trim(), f = fold(raw);
  if (!f) return null;
  if (raw.length <= 3 && SYM[raw.toLowerCase()]) return SYM[raw.toLowerCase()];
  return EL.find(e => fold(e.n) === f || e.alt.some(a => fold(a) === f) || fold(e.vi) === f) || null;
}

/* ---------- layout ---------- */
export function neighbours(e) {
  const at = (x, y) => EL.find(o => o.x === x && o.y === y);
  return [at(e.x - 1, e.y), at(e.x + 1, e.y), at(e.x, e.y - 1), at(e.x, e.y + 1)].filter(Boolean)
    .filter(o => (o.y <= 7) === (e.y <= 7));   /* the f rows sit apart: their neighbours are each other */
}
export const groupLabel = e => (e.g ? 'Group ' + e.g + ' (' + e.gr + ')' : e.cat === 'lanthanide' ? 'Lanthanides (f-block)' : 'Actinides (f-block)');

/* ---------- electrons ---------- */
const L = 'spdf', CAP = { s: 2, p: 6, d: 10, f: 14 };
/* the configuration as subshells [n, letter, count], core expanded, in n order */
const CORE = { He: '1s2', Ne: '1s2 2s2 2p6', Ar: '1s2 2s2 2p6 3s2 3p6', Kr: '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6',
  Xe: '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6', Rn: '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6 4f14 5d10 6s2 6p6' };
export function subshells(e) {
  let c = e.cfg;
  const m = /^\[(\w+)\]\s*(.*)$/.exec(c);
  if (m) c = CORE[m[1]] + ' ' + m[2];
  const out = [];
  c.replace(/(\d)([spdf])(\d+)/g, (_, n, l, k) => { out.push([+n, l, +k]); return ''; });
  return out.sort((a, b) => a[0] - b[0] || L.indexOf(a[1]) - L.indexOf(b[1]));
}
/* the order a "Build" adds electrons: by energy (Madelung: n + l, then n), ending at the real configuration */
export function buildOrder(e) {
  const subs = subshells(e).slice().sort((a, b) => (a[0] + L.indexOf(a[1])) - (b[0] + L.indexOf(b[1])) || a[0] - b[0]);
  const out = [];
  subs.forEach(([n, l, k]) => { for (let i = 0; i < k; i++) out.push([n, l]); });
  return out;
}
export const capOf = l => CAP[l];
/* shells for an ion: lose electrons from the outermost shell first (4s goes before 3d, as in real ions),
   gain them in the outermost shell */
export function ionShells(e, charge) {
  const sh = e.sh.slice();
  if (charge > 0) {
    let k = charge;
    for (let i = sh.length - 1; i >= 0 && k > 0; i--) { const take = Math.min(sh[i], k); sh[i] -= take; k -= take; }
    while (sh.length && sh[sh.length - 1] === 0) sh.pop();
  } else if (charge < 0) sh[sh.length - 1] -= charge;
  return sh;
}
/* the noble gas with the same shells, if any (Na⁺ -> Ne) */
export function nobleLike(shells) {
  const k = shells.join(',');
  const z = NOBLE.find(n => EL[n - 1] && EL[n - 1].sh.join(',') === k);
  return z ? EL[z - 1] : null;
}
export const valence = e => e.sh[e.sh.length - 1];
/* Charges written as chemists write them: Na⁺, Mg²⁺, Cl⁻, O²⁻ */
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻' };
export const sup = s => String(s).split('').map(c => SUP[c] || c).join('');
export const ionName = (sym, charge) => sym + (charge ? sup((Math.abs(charge) > 1 ? Math.abs(charge) : '') + (charge > 0 ? '+' : '-')) : '');
export const cfgPretty = cfg => cfg.replace(/(\d)([spdf])(\d+)/g, (_, n, l, k) => n + l + sup(k));

/* the elements the 2018 Vietnamese books and Cambridge courses start with */
export const FIRST20 = e => e.z <= 20;
export const MAIN = e => e.g && (e.g <= 2 || e.g >= 13);
