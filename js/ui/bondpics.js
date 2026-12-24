/* Pictures for zones 4–6 (elements-v3): orbital boxes, the filling-order chart, dot-and-cross molecules,
   electron transfer between ions, and an ionic lattice. Everything is drawn from the data, nothing is a stored image. */
import { BY, capOf, subshells, sup } from '../engine/elements.js';
import { MOLS, OUTER, transferOf } from '../engine/lessons-r3.js';
import { AR, EQUATIONS, atomsOf, eqText, mr, sideAtoms } from '../engine/lessons-r4.js';
import { sceneHTML } from './scenes.js';
import { esc } from './ui.js';

const DOT = '#1f2b33', CROSS = '#1d6a98';
const dot = (x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.1" fill="${DOT}"/>`;
const cross = (x, y) => `<path d="M${(x - 3).toFixed(1)} ${(y - 3).toFixed(1)}l6 6M${(x + 3).toFixed(1)} ${(y - 3).toFixed(1)}l-6 6" stroke="${CROSS}" stroke-width="1.8" stroke-linecap="round"/>`;
const mark = (k, x, y) => (k === 'x' ? cross(x, y) : dot(x, y));
const rad = a => a * Math.PI / 180;

/* ---------- orbital boxes, from the real configuration ---------- */
export function boxesHTML(z) {
  const e = BY(z), subs = subshells(e);
  const core = z > 18 ? '[Ar]' : z > 10 ? '[Ne]' : '', inCore = ([n, l]) => (z > 18 ? n < 3 || (n === 3 && l !== 'd') : z > 10 ? n < 3 : false);
  let h = `<div class="orb pic-orb" role="img" aria-label="Orbital boxes of ${esc(e.n)}">` + (core ? `<div class="sub"><div class="core">${core}</div><div class="lbl">core</div></div>` : '');
  subs.filter(s => !inCore(s)).forEach(([n, l, k]) => {
    const boxes = capOf(l) / 2, ups = Math.min(k, boxes), downs = Math.max(0, k - boxes);
    h += '<div class="sub"><div class="boxes">';
    for (let i = 0; i < boxes; i++) h += `<span class="box">${i < ups ? '↑' : ''}${i < downs ? '↓' : ''}</span>`;
    h += `</div><div class="lbl">${n}${l}${sup(k)}</div></div>`;
  });
  return h + '</div>';
}

/* ---------- the filling-order chart: follow the diagonals ---------- */
export function orderSVG() {
  const L = 'spdf', W = 44, H = 26, x0 = 30, y0 = 22;
  let s = `<svg class="ordersvg" viewBox="0 0 ${x0 + 4 * W + 10} ${y0 + 7 * H + 10}" role="img" aria-label="Filling order: 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s">`;
  for (let d = 1; d <= 8; d++) {   /* n + l = d, drawn from the highest l to the lowest */
    const pts = [];
    for (let l = 3; l >= 0; l--) { const n = d - l; if (n >= 1 && n <= 7 && l < n) pts.push([x0 + l * W + 12, y0 + (n - 1) * H]); }
    if (pts.length === 1) pts.push([pts[0][0] - 2, pts[0][1] + 1]);
    if (pts.length > 1) s += `<path d="M${pts[0][0] + 14} ${pts[0][1] - 9}L${pts[pts.length - 1][0] - 14} ${pts[pts.length - 1][1] + 9}" stroke="#1d6a98" stroke-width="1.4" fill="none" marker-end="url(#oh)" opacity=".7"/>`;
  }
  s += '<defs><marker id="oh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 10 5 0 10z" fill="#1d6a98"/></marker></defs>';
  for (let n = 1; n <= 7; n++) for (let l = 0; l < 4 && l < n; l++) {
    if (n + l > 8) continue;
    s += `<text x="${x0 + l * W + 12}" y="${y0 + (n - 1) * H + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#1f2b33" stroke="#fffdf8" stroke-width="4" paint-order="stroke">${n}${L[l]}</text>`;
  }
  return s + '</svg>';
}

/* ---------- dot-and-cross molecules: the centre atom's electrons are dots, the others' are crosses ---------- */
export function dcSVG(m) {
  const M = MOLS[m], R = 30, D = 44, atoms = [], parts = [];
  const di = M.out.length === 1;
  const c = di ? { s: M.c, x: -D / 2, y: 0, k: 'o', bonds: [] } : { s: M.c, x: 0, y: 0, k: 'o', bonds: [] };
  atoms.push(c);
  M.out.forEach(([s, o, ang]) => {
    const ux = Math.cos(rad(ang)), uy = -Math.sin(rad(ang));
    const a = di ? { s, x: D / 2, y: 0, k: 'x', bonds: [] } : { s, x: ux * D, y: uy * D, k: 'x', bonds: [] };
    atoms.push(a);
    const bx = a.x - c.x, by = a.y - c.y, len = Math.hypot(bx, by), u = [bx / len, by / len], p = [-u[1], u[0]];
    const mx = c.x + bx / 2, my = c.y + by / 2;
    for (let j = 0; j < o; j++) {
      const off = (j - (o - 1) / 2) * 12;
      parts.push(dot(mx + p[0] * (off - 3.6), my + p[1] * (off - 3.6)), cross(mx + p[0] * (off + 3.6), my + p[1] * (off + 3.6)));
    }
    c.bonds.push([Math.atan2(-by, bx) * 180 / Math.PI, o]); a.bonds.push([Math.atan2(by, -bx) * 180 / Math.PI, o]);
  });
  /* lone pairs: on the free side of each atom */
  atoms.forEach(a => {
    const used = a.bonds.reduce((t, b) => t + b[1], 0), lp = (OUTER[a.s] - used) / 2;
    if (lp <= 0) return;
    let angs;
    if (a.bonds.length === 1) {
      const f = a.bonds[0][0] + 180;
      angs = lp === 1 ? [f] : lp === 2 ? [f - 50, f + 50] : [f - 90, f, f + 90];
    } else angs = [90, 270, 0, 180].filter(g => !a.bonds.some(b => Math.abs(((b[0] - g) % 360 + 540) % 360 - 180) < 30)).slice(0, lp);
    angs.forEach(g => {
      const ux = Math.cos(rad(g)), uy = -Math.sin(rad(g)), px = -uy, py = ux, r = R - 1;
      parts.push(mark(a.k, a.x + ux * r + px * 4.2, a.y + uy * r + py * 4.2), mark(a.k, a.x + ux * r - px * 4.2, a.y + uy * r - py * 4.2));
    });
  });
  const xs = atoms.map(a => a.x), ys = atoms.map(a => a.y), pad = R + 10;
  const vx = Math.min(...xs) - pad, vy = Math.min(...ys) - pad, vw = Math.max(...xs) - Math.min(...xs) + 2 * pad, vh = Math.max(...ys) - Math.min(...ys) + 2 * pad + 18;
  const circles = atoms.map(a => `<circle cx="${a.x}" cy="${a.y}" r="${R}" fill="none" stroke="rgba(31,43,51,.45)" stroke-width="1.3"/>`).join('');
  const labels = atoms.map(a => `<text x="${a.x}" y="${a.y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="#1f2b33">${esc(a.s)}</text>`).join('');
  return `<svg class="dcsvg" viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="Dot-and-cross diagram of ${esc(M.name)}, ${esc(M.f)}">${circles}${parts.join('')}${labels}` +
    `<text x="${vx + vw / 2}" y="${vy + vh - 4}" text-anchor="middle" font-size="12" fill="#5b6870">${esc(M.f)}</text></svg>`;
}

/* ---------- electron transfer: [metal ion] and [non-metal ion] with their charges ---------- */
function ringMarks(n, kinds, cx, cy, r) {
  /* electrons in pairs at the top, right, bottom and left */
  const slots = [90, 0, 270, 180], out = [];
  for (let i = 0; i < n; i++) {
    const g = slots[Math.floor(i / 2) % 4], ux = Math.cos(rad(g)), uy = -Math.sin(rad(g)), px = -uy, py = ux, side = i % 2 ? -4.5 : 4.5;
    out.push(mark(kinds[i], cx + ux * r + px * side, cy + uy * r + py * side));
  }
  return out.join('');
}
export function transferSVG(a, b) {
  const t = transferOf(a, b), list = [], R = 28, step = 122;
  for (let i = 0; i < t.nc; i++) list.push(['cat', BY(a)]);
  for (let i = 0; i < t.na; i++) list.push(['an', BY(b)]);
  let s = '';
  list.forEach(([kind, e], i) => {
    const cx = 48 + i * step, cy = 50, ion = kind === 'cat' ? t.cat : t.an;
    const n = kind === 'cat' ? e.sh[e.sh.length - 2] : 8, own = kind === 'cat' ? 0 : e.sh[e.sh.length - 1];
    const kinds = kind === 'cat' ? Array(n).fill('x') : Array(n).fill('o').map((k, j) => (j >= own ? 'x' : 'o'));
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="rgba(31,43,51,.45)" stroke-width="1.3"/>` + ringMarks(n, kinds, cx, cy, R) +
      `<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="#1f2b33">${esc(e.s)}</text>` +
      `<path d="M${cx - 38} ${cy - 40}h-5v80h5M${cx + 38} ${cy - 40}h5v80h-5" fill="none" stroke="#1f2b33" stroke-width="1.4"/>` +
      `<text x="${cx + 47}" y="${cy - 33}" font-size="14" font-weight="700" fill="#1f2b33">${(Math.abs(ion.c) > 1 ? Math.abs(ion.c) : '') + (ion.c > 0 ? '+' : '−')}</text>`;
  });
  const w = Math.max(220, 48 + (list.length - 1) * step + 62);
  return `<svg class="trsvg" viewBox="0 0 ${w} 140" role="img" aria-label="Electron transfer in ${esc(t.f)}">${s}` +
    `<text x="${w / 2}" y="114" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2b33">${esc(t.f)}</text>` +
    `<text x="${w / 2}" y="132" text-anchor="middle" font-size="11" fill="#5b6870">× from the metal · • from the non-metal</text></svg>`;
}

/* ---------- an ionic lattice (sodium chloride) ---------- */
export function latticeSVG() {
  let s = '<svg class="latsvg" viewBox="0 0 200 200" role="img" aria-label="Sodium chloride lattice: each Na⁺ is surrounded by Cl⁻ ions">';
  for (let i = 0; i < 5; i++) s += `<line x1="20" y1="${20 + i * 40}" x2="180" y2="${20 + i * 40}" stroke="rgba(31,43,51,.2)"/><line x1="${20 + i * 40}" y1="20" x2="${20 + i * 40}" y2="180" stroke="rgba(31,43,51,.2)"/>`;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const na = (r + c) % 2 === 0, x = 20 + c * 40, y = 20 + r * 40;
    s += `<circle cx="${x}" cy="${y}" r="${na ? 9 : 14}" fill="var(--c-${na ? 'alkali' : 'halogen'})" stroke="rgba(31,43,51,.4)"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="${na ? 10 : 12}" font-weight="700" fill="#1f2b33">${na ? '+' : '−'}</text>`;
  }
  return s + '</svg>';
}

/* ---------- zones 7–8: a formula and its atoms, an equation with its atom count, the n = m ÷ M triangle, the three steps, the two molar volumes ---------- */
export function formulaHTML(f, withMr) {
  const a = atomsOf(f);
  const tally = Object.entries(a).map(([k, v]) => `<span class="tally"><b>${esc(k)}</b> ${v}${withMr ? ` × ${AR[k]}` : ''}</span>`).join('');
  return `<div class="fpic"><div class="fbig">${esc(f)}</div><div class="tallies">${tally}</div>${withMr ? `<div class="fsum">Mr = ${esc(String(mr(f)))}</div>` : ''}</div>`;
}
export function balanceHTML(i) {
  const e = EQUATIONS[i], L = sideAtoms(e[0]), R = sideAtoms(e[1]);
  const row = o => Object.entries(o).map(([k, v]) => `<span class="tally"><b>${esc(k)}</b> ${v}</span>`).join('');
  return `<div class="fpic"><div class="fbig eqbig">${esc(eqText(e))}</div><div class="sides"><div><span class="small">left</span>${row(L)}</div><div><span class="small">right</span>${row(R)}</div></div></div>`;
}
export function triangleSVG() {
  return `<svg class="trisvg" viewBox="0 0 200 150" role="img" aria-label="The triangle: m on top, n and M below; n = m ÷ M, m = n × M">
<path d="M100 10 190 140H10z" fill="none" stroke="#1f2b33" stroke-width="2" stroke-linejoin="round"/><path d="M45 90h110M100 90v50" stroke="#1f2b33" stroke-width="1.6"/>
<text x="100" y="70" text-anchor="middle" font-size="30" font-weight="700" fill="#1f2b33">m</text>
<text x="66" y="128" text-anchor="middle" font-size="28" font-weight="700" fill="#1d6a98">n</text><text x="134" y="128" text-anchor="middle" font-size="28" font-weight="700" fill="#1f2b33">M</text>
<text x="100" y="122" text-anchor="middle" font-size="18" fill="#5b6870">×</text></svg>`;
}
export function stepsHTML() {
  return `<div class="steps"><span class="step">mass of A</span><span class="arr">÷ M →</span><span class="step">moles of A</span><span class="arr">× ratio →</span><span class="step">moles of B</span><span class="arr">× M →</span><span class="step">mass of B</span></div>`;
}
export function molarHTML() {
  return `<div class="molar"><div><b>24 dm³</b><span>Cambridge, room temperature and pressure</span></div><div><b>24.79 L</b><span>Vietnamese books, 25 °C and 1 bar</span></div></div>`;
}

export function bondPic(p) {
  switch (p.t) {
    case 'scene': return sceneHTML(p.s, p);
    case 'formula': return formulaHTML(p.f, p.mr);
    case 'balance': return balanceHTML(p.e);
    case 'triangle': return triangleSVG();
    case 'steps': return stepsHTML();
    case 'molar': return molarHTML();
    case 'boxes': return boxesHTML(p.z);
    case 'order': return orderSVG();
    case 'dc': return dcSVG(p.m);
    case 'transfer': return transferSVG(p.a, p.b);
    case 'lattice': return latticeSVG();
    default: return '';
  }
}
