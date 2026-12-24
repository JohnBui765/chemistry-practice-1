/* The planetary (Rutherford–Bohr) atom: a nucleus and one ring per shell, the electrons turning slowly on the rings.
   Drawn as SVG. With Reduce Motion nothing turns. The shell counts always come from the element's real
   configuration (data/elements.json), never from a 2, 8, 8, 18 rule. */
import { BY, CAT, EL, buildOrder, capOf, cfgPretty, ionName, ionShells, nobleLike, subshells, sup } from '../engine/elements.js';
import { esc, reduced } from './ui.js';
import { bondPic } from './bondpics.js';

const C = 150, OUT = 140;
const t0 = performance.now();
/* rings keep turning smoothly when the picture is redrawn: each starts where it would be by now */
const phase = dur => -(((performance.now() - t0) / 1000) % dur).toFixed(2) + 's';

/* shells: electrons per shell; opts: { z, a, spin, hide (no counts), fresh (shell index that just gained one) } */
export function atomSVG(shells, opts) {
  opts = opts || {};
  const z = opts.z || 0, a = opts.a || 0, k = shells.length;
  const nucR = z ? 9 + Math.min(15, Math.sqrt(a || z * 2) * 1.25) : 12;
  const r0 = Math.max(nucR + 16, k > 5 ? 26 : 34), step = k > 1 ? Math.min(34, (OUT - r0) / (k - 1)) : 0;
  const spin = opts.spin !== false && !reduced();
  /* the picture is framed to its outer shell, so a small atom fills the space as a big one does */
  const R = Math.max(70, (k === 1 ? r0 + 14 : r0 + step * (k - 1)) + 16);
  let s = `<svg class="atomsvg" viewBox="${C - R} ${C - R} ${2 * R} ${2 * R}" role="img" aria-label="${esc(opts.label || 'Atom: ' + shells.join(', '))}">`;
  /* the nucleus: up to 30 nucleons packed in a sunflower, protons and neutrons in proportion */
  const nN = z ? Math.min(30, a || z) : 0, pShare = a ? z / a : 1;
  if (nN) {
    const rr = Math.max(2.6, nucR / Math.sqrt(nN) * .95);
    for (let i = nN - 1; i >= 0; i--) {
      const ang = i * 2.39996, d = (nucR - rr) * Math.sqrt((i + .5) / nN);
      const isP = Math.round((i + 1) * pShare) > Math.round(i * pShare);
      s += `<circle class="${isP ? 'p' : 'n'}" cx="${(C + d * Math.cos(ang)).toFixed(1)}" cy="${(C + d * Math.sin(ang)).toFixed(1)}" r="${rr.toFixed(1)}"/>`;
    }
  } else s += `<circle class="n" cx="${C}" cy="${C}" r="${nucR}"/><text class="nuc" x="${C}" y="${C + 4}" text-anchor="middle">?</text>`;
  shells.forEach((n, i) => {
    const r = k === 1 ? r0 + 14 : r0 + step * i, val = i === k - 1;
    s += `<circle class="ring${val ? ' val' : ''}" cx="${C}" cy="${C}" r="${r.toFixed(1)}"/>`;
    const er = n > 24 ? 2.6 : n > 14 ? 3.3 : 4.3, dur = 8 + i * 6;
    s += `<g${spin ? ` class="spin" style="animation-duration:${dur}s;animation-delay:${phase(dur)}"` : ''}>`;
    for (let j = 0; j < n; j++) {
      const ang = -Math.PI / 2 + (j / n) * Math.PI * 2 + i * .45;
      const isNew = opts.fresh === i && j === n - 1;
      s += `<circle class="e${val ? ' val' : ''}${isNew ? ' new' : ''}" cx="${(C + r * Math.cos(ang)).toFixed(1)}" cy="${(C + r * Math.sin(ang)).toFixed(1)}" r="${er}"/>`;
    }
    s += '</g>';
    if (!opts.hide && n) {
      const la = -Math.PI / 4, lx = C + (r + 1) * Math.cos(la) + 4, ly = C + (r + 1) * Math.sin(la) - 2;
      s += `<text class="cnt" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${n}</text>`;
    }
  });
  return s + '</svg>';
}

/* ---------- the viewer in the element card ---------- */
let cur = null, charge = 0, building = null, subsOn = false;
const box = () => document.getElementById('atom');

export function showAtom(e) {
  stopBuild();
  cur = e; charge = 0;
  draw();
}
function shellsNow() { return ionShells(cur, charge); }
function draw(fresh) {
  if (!cur) return;
  const sh = building ? building.sh : shellsNow();
  box().innerHTML = atomSVG(sh, { z: cur.z, a: cur.A, fresh, label: `${cur.n} atom: ${sh.join(', ')}` });
  caption(sh);
  document.getElementById('aLose').disabled = !!building || sh.reduce((x, y) => x + y, 0) === 0 || charge >= 4;
  document.getElementById('aGain').disabled = !!building || charge <= -4;
  document.getElementById('aBuild').textContent = building ? 'Stop' : 'Build';
  if (subsOn) drawSubs();
}
function caption(sh) {
  const el = document.getElementById('aCap'), e = cur, n = e.A - e.z, count = sh.reduce((x, y) => x + y, 0);
  const nuc = `${e.z} p⁺ · ${n} n (${esc(e.n.toLowerCase())}-${e.A})`;
  if (building) {
    const [bn, bl] = building.order[building.i - 1] || [];
    el.innerHTML = `${nuc}<br><b>${count}</b> of ${e.z} electrons` + (bn ? ` · this one went into shell ${bn} (${bn}${bl})` : '');
    return;
  }
  if (!charge) { el.innerHTML = `${nuc}<br>${e.z} electrons: <b>${sh.join(', ')}</b>`; return; }
  const ng = nobleLike(sh), name = ionName(e.s, charge);
  el.innerHTML = `<b>${esc(name)}</b>: ${e.z} protons, ${count} electrons, so the charge is ${charge > 0 ? '+' : '−'}${Math.abs(charge)}<br>` +
    (count ? `Shells: <b>${sh.join(', ')}</b>` : 'No electrons left') + (ng ? ` · the same as ${esc(ng.n.toLowerCase())}` : '');
}

/* Build: the electrons arrive one at a time, in the order of their energy */
export function toggleBuild() {
  if (building) { stopBuild(); draw(); return; }
  charge = 0;
  const order = buildOrder(cur), sh = [];
  building = { order, i: 0, sh };
  const stepMs = reduced() ? 120 : cur.z > 36 ? 160 : 420;
  const tick = () => {
    if (!building) return;
    if (building.i >= order.length) { stopBuild(); draw(); return; }
    const [n] = order[building.i++];
    while (sh.length < n) sh.push(0);
    sh[n - 1]++;
    draw(n - 1);
    building.t = setTimeout(tick, stepMs);
  };
  draw();
  building.t = setTimeout(tick, 300);
}
export function stopBuild() { if (building) { clearTimeout(building.t); building = null; } }
export function loseOne() { if (!building) { charge++; draw(); } }
export function gainOne() { if (!building) { charge--; draw(); } }
export function toggleSubs() {
  subsOn = !subsOn;
  document.getElementById('aSub').setAttribute('aria-pressed', String(subsOn));
  document.getElementById('aSubs').hidden = !subsOn;
  if (subsOn) drawSubs();
}
export const atomState = () => (cur ? { z: cur.z, charge, shells: building ? building.sh.slice() : shellsNow(), building: !!building, subs: subsOn } : null);

/* Subshells: the configuration and its orbital boxes (Hund: one arrow in each box before any pairs) */
function drawSubs() {
  const e = cur, el = document.getElementById('aSubs');
  const subs = subshells(e);
  let h = `<div class="cfg">${esc(cfgPretty(e.cfg))}</div><div class="orb">`;
  subs.forEach(([n, l, k]) => {
    const boxes = capOf(l) / 2, ups = Math.min(k, boxes), downs = Math.max(0, k - boxes);
    h += `<div class="sub"><div class="boxes">`;
    for (let i = 0; i < boxes; i++) h += `<span class="box">${i < ups ? '↑' : ''}${i < downs ? '↓' : ''}</span>`;
    h += `</div><div class="lbl">${n}${l}${sup(k)}</div></div>`;
  });
  h += '</div>';
  if (charge) h += `<p class="small center">The boxes show the neutral atom.</p>`;
  el.innerHTML = h;
}

/* ---------- pictures for lessons and questions ---------- */
export function picHTML(p) {
  if (!p) return '';
  const e = p.z ? BY(p.z) : null;
  switch (p.t) {
    case 'atom': return atomSVG(p.hide ? e.sh : e.sh, { z: e.z, a: e.A, hide: p.hide, spin: p.spin });
    case 'ion': return atomSVG(ionShells(e, p.charge), { z: e.z, a: e.A, spin: p.spin });
    case 'arr': return atomSVG(p.sh, { spin: false });
    case 'tile': return tileHTML(e);
    case 'nuclide': return nuclideSVG(e, p.a);
    case 'pair': return nuclideSVG(e, p.a[0]) + nuclideSVG(e, p.a[1]);
    case 'pair2': return p.zs.map(z => { const o = BY(z); return atomSVG(o.sh, { z: o.z, a: o.A, spin: p.spin }); }).join('');
    case 'spot': return spotSVG([p.z]);
    case 'spots': return spotSVG(p.zs);
    default: return bondPic(p);
  }
}
export function tileHTML(e) { return `<div class="tile c-${e.cat}"><span class="z">${e.z}</span>${esc(e.s)}</div>`; }
function nuclideSVG(e, a) {
  return `<svg viewBox="10 10 140 110" role="img" aria-label="${esc(e.n)}-${a}: mass number ${a}, atomic number ${e.z}">
    <text x="78" y="98" font-size="56" font-weight="700" text-anchor="start" fill="#1f2b33">${esc(e.s)}</text>
    <text x="74" y="56" font-size="22" font-weight="600" text-anchor="end" fill="#1d6a98">${a}</text>
    <text x="74" y="104" font-size="22" font-weight="600" text-anchor="end" fill="#a55a10">${e.z}</text>
</svg>`;
}
/* a small periodic table with some cells marked */
export function spotSVG(zs) {
  const cw = 15, ch = 15, x0 = 10, y0 = 14;
  let s = `<svg viewBox="0 0 ${x0 + 18 * cw + 4} ${y0 + 7 * ch + 4}" role="img" aria-label="Where it is on the table" style="width:290px;height:auto">`;
  for (let g = 1; g <= 18; g++) if (g === 1 || g === 2 || g >= 13 || g === 3 || g === 12) s += `<text x="${x0 + (g - .5) * cw}" y="10" font-size="6.5" text-anchor="middle" fill="#5b6870">${g}</text>`;
  EL.filter(e => e.y <= 7).forEach(e => {
    const on = zs.includes(e.z);
    s += `<rect x="${x0 + (e.x - 1) * cw + .6}" y="${y0 + (e.y - 1) * ch + .6}" width="${cw - 1.2}" height="${ch - 1.2}" rx="2" fill="${on ? '#ffd43b' : 'var(--c-' + e.cat + ')'}" stroke="${on ? '#1f2b33' : 'rgba(31,43,51,.25)'}" stroke-width="${on ? 1.2 : .4}"/>`;
    if (on) s += `<text x="${x0 + (e.x - .5) * cw}" y="${y0 + (e.y - .5) * ch + 2.6}" font-size="7.5" font-weight="700" text-anchor="middle" fill="#1f2b33">${esc(e.s)}</text>`;
  });
  for (let p = 1; p <= 7; p++) s += `<text x="3" y="${y0 + (p - .5) * ch + 2}" font-size="6.5" fill="#5b6870">${p}</text>`;
  return s + '</svg>';
}
export const familyName = e => CAT[e.cat].one;
export { EL };
