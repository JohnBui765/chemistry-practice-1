/* Live scenes (elements-v5): demonstrations the student drives, drawn in SVG and moved with requestAnimationFrame.
   A scene is written into the page as <div class="scene" data-scene="name" data-args="{…}"> (sceneHTML) and comes
   to life by itself when it appears (a MutationObserver mounts it). Every scene has a state() that the lesson
   questions check and the tests read, and set() that the tests use. With Reduce Motion, scenes jump between steps
   instead of moving. Numbers come from the engine (FACTS, transferOf, saturation…), never from the drawing. */
import { BY, ionShells } from '../engine/elements.js';
import { transferOf } from '../engine/lessons-r3.js';
import { atomsOf } from '../engine/lessons-r4.js';
import { BODY_MASS, FACTS, bodyAtoms, hormoneName, o2Sites, saturation } from '../engine/lessons-r5.js';
import { esc, reduced } from './ui.js';

const SC = {};
let LAST = null;   /* the scene the student touched last (tests read it) */
export const sceneState = el => { const s = el ? el.__scene : LAST; return s ? s.state() : null; };
export const sceneSet = (obj, el) => { const s = el ? el.__scene : LAST; if (s) s.set(obj); return s ? s.state() : null; };
export const sceneHTML = (name, args) => `<div class="scene" data-scene="${esc(name)}" data-args="${esc(JSON.stringify(args || {}))}" aria-live="polite"></div>`;
export function mountAll(root) {
  (root || document).querySelectorAll('.scene:not([data-on])').forEach(el => {
    const f = SC[el.dataset.scene]; if (!f) return;
    el.dataset.on = '1';
    let args = {}; try { args = JSON.parse(el.dataset.args || '{}'); } catch (e) { /* none */ }
    el.__scene = f(el, args);
    LAST = el.__scene;
    el.addEventListener('pointerdown', () => { LAST = el.__scene; }, true);
  });
}
/* a timeline from 0 to 1 that Play runs, the slider scrubs and Step jumps through (steps are the story's frames) */
function timeline(el, { dur = 3000, steps = [0, 0.25, 0.5, 0.75, 1], onT, label = 'Play' }) {
  const ctl = el.querySelector('.sc-tl');
  ctl.innerHTML = `<button type="button" class="btn sc-play">${label}</button><button type="button" class="btn quiet sc-step" aria-label="Next step">Step ›</button>` +
    `<input type="range" class="sc-slider" min="0" max="1000" value="0" aria-label="Scrub through the animation">`;
  const sl = ctl.querySelector('.sc-slider');
  const T = { t: 0, playing: false };
  const go = t => { T.t = Math.max(0, Math.min(1, t)); sl.value = Math.round(T.t * 1000); onT(T.t); };
  let raf = 0, t0 = 0, from = 0;
  const frame = now => {
    if (!el.isConnected || !T.playing) { T.playing = false; return; }
    const t = from + (now - t0) / dur;
    go(t); if (t >= 1) { T.playing = false; return; }
    raf = requestAnimationFrame(frame);
  };
  T.play = () => {
    if (reduced()) { const n = steps.find(s => s > T.t + 1e-6); go(n == null ? steps[steps.length - 1] : n); return; }
    if (T.t >= 1) go(0);
    T.playing = true; from = T.t; t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  };
  T.step = () => { T.playing = false; const n = steps.find(s => s > T.t + 1e-6); go(n == null ? 0 : n); };
  ctl.querySelector('.sc-play').addEventListener('click', T.play);
  ctl.querySelector('.sc-step').addEventListener('click', T.step);
  sl.addEventListener('input', () => { T.playing = false; go(sl.value / 1000); });
  T.go = go;
  go(0);
  return T;
}
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));   /* 0→1 as t goes from a to b */
const ease = x => x * x * (3 - 2 * x);
const frameSVG = (vb, body, label) => `<svg class="scsvg" viewBox="${vb}" role="img" aria-label="${esc(label)}">${body}</svg>`;
const shell = (title, inner, controls) => `<div class="sc-card"><div class="sc-title">${esc(title)}</div>${inner}<div class="sc-ctl">${controls || ''}</div><div class="sc-tl"></div><p class="sc-cap small"></p></div>`;

/* ============ 1. Electron transfer: Na → Cl (or Mg → O…), from transferOf ============ */
SC.transfer = (el, a) => {
  const za = a.a || 11, zb = a.b || 17, t = transferOf(za, zb), A = BY(za), B = BY(zb), k = t.cat.c;
  el.innerHTML = shell(`${A.n} gives ${k} electron${k > 1 ? 's' : ''} to ${B.n.toLowerCase()}`, '<div class="sc-stage"></div>');
  const stage = el.querySelector('.sc-stage'), cap = el.querySelector('.sc-cap');
  const vA = A.sh[A.sh.length - 1], vB = B.sh[B.sh.length - 1];
  const S = { t: 0, moved: 0 };
  const draw = tt => {
    S.t = tt;
    const fly = ease(seg(tt, 0.15, 0.6)), pull = ease(seg(tt, 0.7, 1));
    S.moved = Math.round(fly * k * 100) / 100 >= k - 1e-9 ? k : Math.floor(fly * k);
    const ax = lerp(70, 92, pull), bx = lerp(210, 172, pull), rA = 34, rB = 38;
    const ionA = fly >= 1, ionB = fly >= 1;
    let s = `<circle cx="${ax}" cy="70" r="${rA}" fill="none" stroke="rgba(31,43,51,${ionA ? .15 : .45})" stroke-width="1.4" ${ionA ? 'stroke-dasharray="3 4"' : ''}/>` +
      `<circle cx="${bx}" cy="70" r="${rB}" fill="none" stroke="rgba(31,43,51,.45)" stroke-width="1.4"/>`;
    /* B's own outer electrons (dots) */
    for (let i = 0; i < vB; i++) { const g = (i / 8) * 2 * Math.PI + Math.PI / 8 + Math.PI / 2; s += `<circle cx="${bx + Math.cos(g) * rB}" cy="${70 - Math.sin(g) * rB}" r="3.2" fill="#1f2b33"/>`; }
    /* the electrons that move (blue crosses), from A's outer shell into B's gaps */
    for (let i = 0; i < k; i++) {
      const g0 = Math.PI / 2 + i * 0.5, x0 = 70 + Math.cos(g0) * rA, y0 = 70 - Math.sin(g0) * rA;
      const g1 = ((vB + i) / 8) * 2 * Math.PI + Math.PI / 8 + Math.PI / 2, x1 = bx + Math.cos(g1) * rB, y1 = 70 - Math.sin(g1) * rB;
      const f = ease(seg(tt, 0.15 + i * 0.1, 0.5 + i * 0.1)), x = lerp(x0, x1, f), y = lerp(y0, y1, f) - Math.sin(f * Math.PI) * 30;
      s += `<path d="M${x - 3.5} ${y - 3.5}l7 7M${x + 3.5} ${y - 3.5}l-7 7" stroke="#1d6a98" stroke-width="2" stroke-linecap="round"/>`;
    }
    void vA;
    const lab = (x, txt) => `<text x="${x}" y="76" text-anchor="middle" font-size="17" font-weight="700" fill="#1f2b33">${esc(txt)}</text>`;
    s += lab(ax, ionA ? A.s + sup(k, '+') : A.s) + lab(bx, ionB ? B.s + sup(-t.an.c, '−') : B.s);
    if (pull > 0) s += `<text x="${(ax + bx) / 2}" y="134" text-anchor="middle" font-size="12" fill="#23824d" opacity="${pull}">opposite charges attract: an ionic bond</text>`;
    stage.innerHTML = frameSVG('0 0 280 144', s, `Electron transfer from ${A.n} to ${B.n}`);
    cap.textContent = tt < 0.15 ? `${A.n} has ${vA} outer electron${vA > 1 ? 's' : ''}; ${B.n.toLowerCase()} has ${vB}.`
      : tt < 0.62 ? `${k > 1 ? 'The electrons move' : 'The electron moves'} from ${A.n.toLowerCase()} to ${B.n.toLowerCase()}.`
      : tt < 0.7 ? `${A.s}${sup(k, '+')} (${ionShells(A, k).join(', ')}) and ${B.s}${sup(-t.an.c, '−')} (${ionShells(B, t.an.c).join(', ')}): both have full outer shells.`
      : 'The two ions pull together.';
  };
  const T = timeline(el, { dur: 3200, steps: [0.15, 0.62, 0.7, 1], onT: draw });
  return { state: () => ({ t: S.t, moved: S.moved, charge: S.t >= 0.62 ? k : 0 }), set: o => { if ('t' in o) T.go(o.t); } };
};
const sup = (n, sign) => String(n > 1 ? n : '').split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('') + (sign === '+' ? '⁺' : '⁻');

/* ============ 2. The lattice in three states: does it conduct? ============ */
SC.lattice3 = el => {
  el.innerHTML = shell('Sodium chloride: solid, molten or dissolved', '<div class="sc-stage"></div>',
    '<div class="seg sc-seg" role="group" aria-label="State">' + ['solid', 'molten', 'dissolved'].map(s => `<button type="button" data-state="${s}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('') + '</div>');
  const stage = el.querySelector('.sc-stage'), cap = el.querySelector('.sc-cap'); el.querySelector('.sc-tl').remove();
  const S = { state: 'solid', conducts: false, tick: 0 };
  let raf = 0;
  const ions = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) ions.push({ na: (r + c) % 2 === 0, x0: 40 + c * 34, y0: 40 + r * 30, ph: (r * 7 + c * 3) % 10 });
  const draw = () => {
    const tt = S.tick / 60, st = S.state;
    let s = '';
    /* the circuit: battery, wires, bulb */
    s += `<path d="M30 160 H110 M170 160 H250 M30 160 V20 M250 160 V20" stroke="#5b6870" stroke-width="2" fill="none"/>` +
      `<rect x="110" y="152" width="60" height="16" rx="3" fill="none" stroke="#5b6870"/><text x="140" y="164" text-anchor="middle" font-size="10" fill="#5b6870">battery</text>` +
      `<rect x="22" y="20" width="16" height="40" fill="#d3dbe2"/><rect x="242" y="20" width="16" height="40" fill="#d3dbe2"/>` +
      `<circle cx="140" cy="186" r="11" fill="${S.conducts ? '#ffd43b' : 'none'}" stroke="#1f2b33"/><text x="140" y="190" text-anchor="middle" font-size="9">bulb</text>`;
    if (st === 'dissolved') for (let i = 0; i < 14; i++) { const x = 50 + ((i * 53 + S.tick * 0.6) % 190), y = 30 + ((i * 37) % 110); s += `<text x="${x}" y="${y}" font-size="8" fill="#8a969c">H₂O</text>`; }
    ions.forEach((o, i) => {
      let x = o.x0, y = o.y0;
      if (st === 'solid') { x += Math.sin(tt * 12 + o.ph) * (reduced() ? 0 : 1.5); y += Math.cos(tt * 11 + o.ph) * (reduced() ? 0 : 1.5); }
      else {
        const drift = (o.na ? 1 : -1) * ((S.tick * (st === 'molten' ? 0.5 : 0.7) + i * 17) % 200);
        x = 40 + (((o.x0 - 40 + drift) % 190) + 190) % 190; y = o.y0 + Math.sin(tt * 3 + o.ph) * 6 + (st === 'dissolved' ? (i % 3) * 6 : 0);
      }
      s += `<circle cx="${x}" cy="${y}" r="${o.na ? 8 : 11}" fill="var(--c-${o.na ? 'alkali' : 'halogen'})" stroke="rgba(31,43,51,.4)"/><text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="9" font-weight="700">${o.na ? '+' : '−'}</text>`;
    });
    stage.innerHTML = frameSVG('0 0 280 204', s, `Sodium chloride, ${st}: the bulb is ${S.conducts ? 'on' : 'off'}`);
  };
  const loop = () => { if (!el.isConnected) return; S.tick++; draw(); if (!reduced()) raf = requestAnimationFrame(loop); };
  const setState = st => {
    S.state = st; S.conducts = st !== 'solid';
    el.querySelectorAll('[data-state]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.state === st)));
    cap.textContent = st === 'solid' ? 'Solid: the ions are held in place, so no current flows and the bulb stays off.'
      : st === 'molten' ? 'Molten (above 801 °C): the ions can move to the electrodes, so the bulb lights.'
      : 'Dissolved in water: the ions separate and move, so the bulb lights.';
    draw();
  };
  el.querySelector('.sc-seg').addEventListener('click', e => { const b = e.target.closest('[data-state]'); if (b) setState(b.dataset.state); });
  setState('solid'); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  return { state: () => ({ state: S.state, conducts: S.conducts }), set: o => { if (o.state) setState(o.state); } };
};

/* ============ 3. Haemoglobin: four sites, an oxygen slider, carbon monoxide ============ */
SC.hb = el => {
  el.innerHTML = shell('Haemoglobin: four haem sites', '<div class="sc-stage"></div>',
    `<label class="sc-row">Oxygen <input type="range" class="sc-p" min="0" max="110" value="40" aria-label="Oxygen partial pressure, mmHg"><span class="sc-pv tab-num"></span></label>` +
    `<div class="sc-row"><span>Carbon monoxide on</span><button type="button" class="btn quiet sc-co-" aria-label="One fewer site with carbon monoxide">−</button><b class="sc-cov tab-num">0</b><button type="button" class="btn quiet sc-co+" aria-label="One more site with carbon monoxide">+</button><span class="small">sites</span></div>`);
  el.querySelector('.sc-tl').remove();
  const stage = el.querySelector('.sc-stage'), cap = el.querySelector('.sc-cap');
  const S = { p: 40, co: 0, o2: 0, sat: 0 };
  const draw = () => {
    S.sat = saturation(S.p); S.o2 = o2Sites(S.p, S.co);
    const pos = [[70, 50], [130, 50], [70, 110], [130, 110]];
    let s = `<ellipse cx="100" cy="80" rx="86" ry="66" fill="#fbeceb" stroke="rgba(31,43,51,.25)"/>`;
    pos.forEach(([x, y], i) => {
      const what = i < S.co ? 'CO' : i < S.co + S.o2 ? 'O₂' : '';
      s += `<rect x="${x - 20}" y="${y - 16}" width="40" height="32" rx="8" fill="#fffdf8" stroke="rgba(31,43,51,.35)"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700">Fe²⁺</text>`;
      if (what) s += `<g class="sc-pop"><rect x="${x - 16}" y="${y - 34}" width="32" height="16" rx="8" fill="${what === 'CO' ? '#5b6870' : '#1d6a98'}"/><text x="${x}" y="${y - 22}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${what}</text></g>`;
    });
    /* the S-shaped curve, with the current point */
    const gx = 200, gy = 140, gw = 140, gh = 110;
    let path = '';
    for (let p = 0; p <= 110; p += 2) path += (p ? 'L' : 'M') + (gx + p / 110 * gw).toFixed(1) + ' ' + (gy - saturation(p) * gh).toFixed(1);
    s += `<path d="M${gx} ${gy - gh}V${gy}H${gx + gw}" stroke="#8a969c" fill="none"/><path d="${path}" stroke="#c43b3b" stroke-width="2" fill="none"/>` +
      `<circle cx="${gx + S.p / 110 * gw}" cy="${gy - S.sat * gh}" r="5" fill="#c43b3b"/>` +
      `<text x="${gx + FACTS.po2Tissue / 110 * gw}" y="${gy + 14}" font-size="9" text-anchor="middle" fill="#5b6870">muscle</text><text x="${gx + FACTS.po2Lungs / 110 * gw}" y="${gy + 14}" font-size="9" text-anchor="middle" fill="#5b6870">lungs</text>` +
      `<text x="${gx - 4}" y="${gy - gh + 4}" font-size="9" text-anchor="end" fill="#5b6870">100%</text><text x="${gx + gw / 2}" y="${gy + 26}" font-size="9" text-anchor="middle" fill="#5b6870">oxygen, mmHg</text>`;
    stage.innerHTML = frameSVG('0 0 350 172', s, `Haemoglobin: ${S.o2} of 4 sites carry oxygen, ${S.co} hold carbon monoxide`);
    el.querySelector('.sc-pv').textContent = S.p + ' mmHg';
    el.querySelector('.sc-cov').textContent = S.co;
    cap.textContent = `${S.o2} of 4 sites carry O₂${S.co ? `, ${S.co} held by CO` : ''}. ` + (S.co ? 'Carbon monoxide binds more than 200 times more strongly than oxygen and stays, so those sites carry nothing; it also makes the others let go of O₂ less easily.'
      : S.p >= 90 ? 'Lung oxygen levels: nearly every site fills.' : S.p <= 45 && S.p >= 30 ? 'Resting muscle: some sites let their oxygen go.' : 'The curve is S-shaped: once one site fills, the next fills more easily.');
  };
  const p = el.querySelector('.sc-p');
  p.addEventListener('input', () => { S.p = +p.value; draw(); });
  el.querySelector('.sc-co-').addEventListener('click', () => { S.co = Math.max(0, S.co - 1); draw(); });
  el.querySelector('.sc-co\\+').addEventListener('click', () => { S.co = Math.min(4, S.co + 1); draw(); });
  draw();
  return { state: () => ({ p: S.p, co: S.co, o2: S.o2, sat: Math.round(S.sat * 1000) / 1000 }), set: o => { if ('p' in o) { S.p = o.p; p.value = o.p; } if ('co' in o) S.co = o.co; draw(); } };
};

/* ============ 4. The nerve: fire it, watch Na⁺ in and K⁺ out, run the pump ============ */
SC.nerve = el => {
  el.innerHTML = shell('A nerve cell: Na⁺ in, K⁺ out', '<div class="sc-stage"></div>',
    '<div class="btnrow"><button type="button" class="btn primary sc-fire">Fire</button><button type="button" class="btn sc-pump">Run the pump (1 ATP)</button></div>');
  const stage = el.querySelector('.sc-stage'), cap = el.querySelector('.sc-cap');
  const S = { t: 0, fired: 0, naOut: 0, kIn: 0, atp: 0 };
  /* the voltage at a point the wave reached a time d ago (a simple, fixed action-potential shape) */
  const vAt = d => (d < 0 ? FACTS.rest : d < 0.08 ? lerp(FACTS.rest, FACTS.peak, d / 0.08) : d < 0.2 ? lerp(FACTS.peak, -80, (d - 0.08) / 0.12) : d < 0.35 ? lerp(-80, FACTS.rest, (d - 0.2) / 0.15) : FACTS.rest);
  const draw = tt => {
    S.t = tt;
    const front = tt * 1.4 - 0.2;   /* where the signal is along the axon, 0 to 1 */
    let s = `<rect x="10" y="40" width="260" height="40" rx="20" fill="#f2f6f8" stroke="rgba(31,43,51,.35)"/><text x="14" y="34" font-size="10" fill="#5b6870">outside: more Na⁺</text><text x="14" y="96" font-size="10" fill="#5b6870">inside: more K⁺</text>`;
    for (let i = 0; i < 8; i++) {
      const x = 26 + i * 32, d = S.fired ? front - i / 8 : -1, v = vAt(d);
      const na = d > 0 && d < 0.12, k = d >= 0.08 && d < 0.3;
      s += `<rect x="${x - 6}" y="38" width="12" height="44" rx="3" fill="${v > 0 ? '#f6e98f' : '#fffdf8'}" stroke="rgba(31,43,51,.25)"/>`;
      if (na) s += `<text x="${x}" y="${lerp(30, 66, seg(d, 0, 0.12))}" text-anchor="middle" font-size="10" font-weight="700" fill="#a55a10">Na⁺</text>`;
      if (k) s += `<text x="${x}" y="${lerp(66, 28, seg(d, 0.08, 0.3))}" text-anchor="middle" font-size="10" font-weight="700" fill="#1d6a98">K⁺</text>`;
    }
    /* the voltage trace at the middle of the axon */
    const gx = 20, gy = 190, gw = 240, gh = 70, y = v => gy - (v + 90) / 130 * gh;
    let trace = '';
    for (let q = 0; q <= 60; q++) { const tq = q / 60 * tt; trace += (q ? 'L' : 'M') + (gx + tq * gw).toFixed(1) + ' ' + y(S.fired ? vAt(tq * 1.4 - 0.2 - 0.5) : FACTS.rest).toFixed(1); }
    s += `<path d="M${gx} ${gy - gh}V${gy}H${gx + gw}" stroke="#8a969c" fill="none"/><path d="M${gx} ${y(0)}H${gx + gw}" stroke="#8a969c" stroke-dasharray="2 3"/>` +
      `<path d="${trace}" stroke="#c43b3b" stroke-width="2" fill="none"/><text x="${gx + 2}" y="${y(FACTS.peak) - 2}" font-size="9" fill="#5b6870">+30 mV</text><text x="${gx + 2}" y="${y(FACTS.rest) + 10}" font-size="9" fill="#5b6870">−70 mV</text><text x="${gx + gw}" y="${gy + 12}" font-size="9" text-anchor="end" fill="#5b6870">voltage in the middle of the axon</text>`;
    s += `<text x="270" y="118" text-anchor="end" font-size="11" fill="#1f2b33">pump: ${S.naOut} Na⁺ out · ${S.kIn} K⁺ in · ${S.atp} ATP</text>`;
    stage.innerHTML = frameSVG('0 0 280 210', s, `Nerve signal; the pump has moved ${S.naOut} sodium ions out and ${S.kIn} potassium ions in`);
    cap.textContent = !S.fired ? 'At rest the inside is about −70 mV. Tap Fire.'
      : tt < 0.5 ? 'Na⁺ channels open and Na⁺ rushes in: the inside turns positive.'
      : tt < 0.85 ? 'Then K⁺ channels open and K⁺ flows out: the voltage falls back.'
      : 'The signal has passed along the axon. Over time the pump keeps more Na⁺ outside and more K⁺ inside.';
  };
  const T = timeline(el, { dur: 3500, steps: [0.3, 0.6, 1], onT: draw, label: 'Replay' });
  const fire = () => { S.fired++; T.go(0); T.play(); };
  const pump = () => { S.naOut += FACTS.pumpNa; S.kIn += FACTS.pumpK; S.atp++; draw(S.t); };
  el.querySelector('.sc-fire').addEventListener('click', fire);
  el.querySelector('.sc-pump').addEventListener('click', pump);
  return { state: () => ({ t: S.t, fired: S.fired, naOut: S.naOut, kIn: S.kIn, atp: S.atp }),
    set: o => { for (let i = 0; i < (o.pumps || 0); i++) pump(); if (o.fire) { S.fired++; T.go(1); } } };
};

/* ============ 5. Muscle: Ca²⁺ released, filaments slide; and bone's mineral ============ */
SC.muscle = el => {
  const ha = atomsOf(FACTS.hydroxyapatite);
  el.innerHTML = shell('Calcium makes a muscle contract', '<div class="sc-stage"></div>') +
    `<div class="sc-card"><div class="sc-title">Bone mineral: hydroxyapatite</div><div class="fpic"><div class="fbig">${esc(FACTS.hydroxyapatite)}</div><div class="tallies">${Object.entries(ha).map(([k, v]) => `<span class="tally"><b>${k}</b> ${v}</span>`).join('')}</div><div class="small">10 Ca²⁺ = 20+ · 6 PO₄³⁻ + 2 OH⁻ = 20−</div></div></div>`;
  const stage = el.querySelector('.sc-stage'), cap = el.querySelector('.sc-cap');
  const S = { t: 0, contracted: false, released: 0 };
  const draw = tt => {
    S.t = tt;
    const out = ease(seg(tt, 0.05, 0.3)) - ease(seg(tt, 0.65, 0.9)), slide = ease(seg(tt, 0.25, 0.5)) - ease(seg(tt, 0.75, 1));
    S.contracted = slide > 0.95; S.released = Math.round(out * 8);
    const L = lerp(240, 170, slide), x0 = 140 - L / 2;
    let s = `<rect x="20" y="10" width="240" height="22" rx="8" fill="#ecdcb7" stroke="rgba(31,43,51,.25)"/><text x="140" y="25" text-anchor="middle" font-size="10">Ca²⁺ store (sarcoplasmic reticulum)</text>`;
    for (let i = 0; i < 8; i++) { const x = 40 + i * 27, y = lerp(21, 46 + (i % 2) * 7, out); s += `<text x="${x}" y="${y}" font-size="9" font-weight="700" fill="#a55a10">Ca²⁺</text>`; }
    /* thin filaments from the ends, thick ones in the middle */
    s += `<path d="M${x0} 60V120M${x0 + L} 60V120" stroke="#1f2b33" stroke-width="3"/>`;
    for (let r = 0; r < 3; r++) {
      const y = 66 + r * 22;
      s += `<path d="M${x0} ${y}H${x0 + L * 0.42}M${x0 + L} ${y}H${x0 + L * 0.58}" stroke="#1d6a98" stroke-width="2"/>`;
      s += `<rect x="${140 - 40}" y="${y + 6}" width="80" height="6" rx="3" fill="#8a969c"/>`;
    }
    s += `<text x="140" y="140" text-anchor="middle" font-size="11" fill="#1f2b33">length ${Math.round(L / 240 * 100)}%</text>`;
    stage.innerHTML = frameSVG('0 0 280 150', s, `Muscle at ${Math.round(L / 240 * 100)} percent of its length`);
    cap.textContent = tt < 0.05 ? 'Tap Play to send a nerve signal.' : tt < 0.3 ? 'The signal releases Ca²⁺ from its store.' : tt < 0.55 ? 'Ca²⁺ binds to the filaments, which slide past each other: the muscle contracts.'
      : tt < 0.8 ? 'Pumps use ATP to move Ca²⁺ back into the store.' : 'Without Ca²⁺ the filaments slide back: the muscle relaxes.';
  };
  const T = timeline(el, { dur: 4000, steps: [0.2, 0.55, 0.8, 1], onT: draw, label: 'Send a signal' });
  return { state: () => ({ t: S.t, contracted: S.contracted, released: S.released }), set: o => { if ('t' in o) T.go(o.t); } };
};

/* ============ 6. Zinc: carbonic anhydrase turns CO₂ + H₂O into H⁺ + HCO₃⁻ ============ */
SC.zinc = el => {
  el.innerHTML = shell('Carbonic anhydrase: CO₂ + H₂O → H⁺ + HCO₃⁻', '<div class="sc-stage"></div>',
    '<div class="seg sc-seg" role="group" aria-label="Enzyme"><button type="button" data-en="1">With the zinc enzyme</button><button type="button" data-en="0">Without</button></div>');
  const stage = el.querySelector('.sc-stage'), cap = el.querySelector('.sc-cap');
  const S = { t: 0, enzyme: true, converted: 0 };
  let last = 0;
  const draw = tt => {
    S.t = tt;
    if (S.enzyme && tt >= 0.6 && last < 0.6) S.converted++;
    last = tt;
    const dock = ease(seg(tt, 0, 0.35)), split = ease(seg(tt, 0.4, 0.6)), leave = ease(seg(tt, 0.6, 1));
    let s = `<path d="M60 120 Q140 30 220 120" fill="#e8f1f8" stroke="rgba(31,43,51,.25)"/><circle cx="140" cy="96" r="14" fill="#d3dbe2" stroke="#1f2b33"/><text x="140" y="100" text-anchor="middle" font-size="10" font-weight="700">Zn²⁺</text><text x="140" y="140" text-anchor="middle" font-size="10" fill="#5b6870">active site</text>`;
    if (S.enzyme) {
      if (tt < 0.6) {
        s += `<text x="${lerp(20, 112, dock)}" y="${lerp(30, 78, dock)}" font-size="12" font-weight="700">CO₂</text><text x="${lerp(250, 152, dock)}" y="${lerp(30, 78, dock)}" font-size="12" font-weight="700" fill="#1d6a98">H₂O</text>`;
        if (split > 0) s += `<text x="140" y="60" text-anchor="middle" font-size="11" fill="#23824d" opacity="${split}">bonds break and form</text>`;
      } else {
        s += `<text x="${lerp(112, 20, leave)}" y="${lerp(78, 30, leave)}" font-size="12" font-weight="700" fill="#a55a10">HCO₃⁻</text><text x="${lerp(160, 250, leave)}" y="${lerp(78, 30, leave)}" font-size="12" font-weight="700">H⁺</text>`;
      }
    } else {
      s += `<text x="${30 + Math.sin(tt * 6) * 10}" y="40" font-size="12" font-weight="700">CO₂</text><text x="${230 + Math.cos(tt * 6) * 10}" y="44" font-size="12" font-weight="700" fill="#1d6a98">H₂O</text>`;
    }
    s += `<text x="10" y="144" font-size="11">${S.converted} converted</text>`;
    stage.innerHTML = frameSVG('0 0 280 150', s, `Carbonic anhydrase, ${S.converted} molecules converted`);
    cap.textContent = S.enzyme ? 'CO₂ and water meet at the zinc ion, which helps the bonds rearrange. With the enzyme this happens about a million times a second.'
      : 'Without the enzyme the same reaction is far slower, so almost nothing changes in the time shown.';
  };
  const T = timeline(el, { dur: 2400, steps: [0.35, 0.6, 1], onT: draw, label: 'Play one reaction' });
  const setEn = on => { S.enzyme = on; el.querySelectorAll('[data-en]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.en === '1') === on))); last = 0; T.go(0); };
  el.querySelector('.sc-seg').addEventListener('click', e => { const b = e.target.closest('[data-en]'); if (b) setEn(b.dataset.en === '1'); });
  setEn(true);
  return { state: () => ({ t: S.t, enzyme: S.enzyme, converted: S.converted }), set: o => { if ('enzyme' in o) setEn(o.enzyme); for (let i = S.converted; i < (o.converted || 0); i++) { T.go(0); T.go(1); } } };
};

/* ============ 7. Iodine: four positions on the hormone; T4, T3 or reverse T3 ============ */
SC.iodine = el => {
  el.innerHTML = shell('Tap a position to add or take off iodine', '<div class="sc-stage"></div>');
  el.querySelector('.sc-tl').remove();
  const stage = el.querySelector('.sc-stage'), cap = el.querySelector('.sc-cap');
  const S = { sites: [0, 0, 0, 0] };
  const POS = [[86, 40, 'inner 3'], [86, 120, 'inner 5'], [194, 40, "outer 3′"], [194, 120, "outer 5′"]];
  const hex = (cx, cy) => { let d = ''; for (let i = 0; i < 6; i++) { const g = Math.PI / 6 + i * Math.PI / 3; d += (i ? 'L' : 'M') + (cx + Math.cos(g) * 28).toFixed(1) + ' ' + (cy + Math.sin(g) * 28).toFixed(1); } return d + 'Z'; };
  const draw = () => {
    const name = hormoneName(S.sites), n = S.sites.filter(Boolean).length;
    let s = `<path d="${hex(86, 80)}" fill="none" stroke="#1f2b33" stroke-width="2"/><path d="${hex(194, 80)}" fill="none" stroke="#1f2b33" stroke-width="2"/><text x="140" y="84" text-anchor="middle" font-size="12" font-weight="700">O</text><path d="M114 80H130M150 80H166" stroke="#1f2b33" stroke-width="2"/><text x="40" y="84" text-anchor="middle" font-size="10" fill="#5b6870">inner</text><text x="248" y="84" text-anchor="middle" font-size="10" fill="#5b6870">outer</text>`;
    POS.forEach(([x, y, lab], i) => {
      const on = !!S.sites[i];
      s += `<g class="sc-tap" data-i="${i}" role="button" aria-label="${lab}: ${on ? 'iodine, tap to remove' : 'empty, tap to add iodine'}" tabindex="0"><circle cx="${x}" cy="${y}" r="17" fill="${on ? '#d8c4ee' : '#fffdf8'}" stroke="#1f2b33" stroke-dasharray="${on ? '' : '3 3'}"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700">${on ? 'I' : '+'}</text></g>`;
    });
    s += `<text x="140" y="160" text-anchor="middle" font-size="13" font-weight="700">${n} iodine · ${name}</text>`;
    stage.innerHTML = frameSVG('0 0 280 170', s, `${n} iodine atoms: ${name}`);
    cap.textContent = name === 'T4' ? 'Thyroxine, T4: 4 iodine atoms. The iodine comes from food, for example iodised salt.' : name === 'T3' ? 'T3: 3 iodine atoms, both inner ones kept. This is the more active form.'
      : name === 'reverse T3' ? 'Three iodines, but one inner one missing: this is reverse T3, which does not act as the hormone.' : 'Thyroid hormones carry 3 or 4 iodine atoms.';
  };
  stage.addEventListener('click', e => { const g = e.target.closest('[data-i]'); if (g) { S.sites[+g.dataset.i] = S.sites[+g.dataset.i] ? 0 : 1; draw(); } });
  stage.addEventListener('keydown', e => { const g = e.target.closest('[data-i]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); S.sites[+g.dataset.i] = S.sites[+g.dataset.i] ? 0 : 1; draw(); } });
  draw();
  return { state: () => ({ sites: S.sites.slice(), count: S.sites.filter(Boolean).length, name: hormoneName(S.sites) }), set: o => { if (o.sites) S.sites = o.sites.slice(); draw(); } };
};

/* ============ 8. Enamel: acid attacks, with and without fluoride ============ */
SC.enamel = el => {
  el.innerHTML = shell('Tooth enamel and acid', '<div class="sc-stage"></div>',
    '<div class="btnrow"><button type="button" class="btn sc-f">Swap in fluoride</button><button type="button" class="btn primary sc-acid">Acid attack</button><button type="button" class="btn quiet sc-reset">Start again</button></div>');
  el.querySelector('.sc-tl').remove();
  const stage = el.querySelector('.sc-stage'), cap = el.querySelector('.sc-cap');
  const COLS = 8, ROWS = 4;
  const S = { fluoride: false, attacks: 0, lost: 0, grid: [] };
  const reset = () => { S.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(3)); S.attacks = 0; S.lost = 0; S.fluoride = false; };
  /* each unit has 3 "hits" of strength; an attack takes all 3 from the top unit of each column (hydroxyapatite),
     but only 1 from a fluorapatite unit: fluorapatite resists acid better */
  const attack = () => {
    S.attacks++;
    for (let c = 0; c < COLS; c++) {
      const r = S.grid.findIndex(row => row[c] > 0); if (r < 0) continue;
      S.grid[r][c] = Math.max(0, S.grid[r][c] - (S.fluoride ? 1 : 3));
      if (S.grid[r][c] === 0) S.lost++;
    }
    draw(true);
  };
  const draw = rain => {
    let s = `<rect x="10" y="40" width="260" height="${ROWS * 26 + 6}" rx="6" fill="#fffdf8" stroke="rgba(31,43,51,.25)"/>`;
    S.grid.forEach((row, r) => row.forEach((v, c) => {
      if (!v) return;
      const x = 16 + c * 32, y = 44 + r * 26;
      s += `<rect x="${x}" y="${y}" width="28" height="22" rx="4" fill="${S.fluoride ? '#cde3f4' : '#f3ecd9'}" stroke="rgba(31,43,51,.3)" opacity="${0.4 + v * 0.2}"/><text x="${x + 14}" y="${y + 15}" text-anchor="middle" font-size="9">${S.fluoride ? 'F' : 'OH'}</text>`;
    }));
    if (rain && !reduced()) for (let i = 0; i < 10; i++) s += `<text x="${20 + i * 26}" y="30" font-size="10" fill="#c43b3b" class="sc-rain" style="animation-delay:${i * 40}ms">H⁺</text>`;
    s += `<text x="270" y="18" text-anchor="end" font-size="11">${S.attacks} attack${S.attacks === 1 ? '' : 's'} · ${S.lost} of ${ROWS * COLS} units dissolved</text>`;
    stage.innerHTML = frameSVG('0 0 280 160', s, `Enamel after ${S.attacks} acid attacks: ${S.lost} units dissolved${S.fluoride ? ', with fluoride' : ''}`);
    el.querySelector('.sc-f').setAttribute('aria-pressed', String(S.fluoride));
    cap.textContent = S.fluoride ? 'F⁻ has taken the place of OH⁻: fluorapatite, Ca₁₀(PO₄)₆F₂. The same acid now dissolves much less.'
      : 'Hydroxyapatite, Ca₁₀(PO₄)₆(OH)₂. Acid (H⁺) from bacteria dissolves the top layer.';
  };
  el.querySelector('.sc-acid').addEventListener('click', attack);
  el.querySelector('.sc-f').addEventListener('click', () => { S.fluoride = true; draw(); });
  el.querySelector('.sc-reset').addEventListener('click', () => { reset(); draw(); });
  reset(); draw();
  return { state: () => ({ fluoride: S.fluoride, attacks: S.attacks, lost: S.lost }),
    set: o => { if ('fluoride' in o) S.fluoride = !!o.fluoride; for (let i = S.attacks; i < (o.attacks || 0); i++) attack(); draw(); } };
};

/* ============ 9. The body by element: by mass, or by number of atoms ============ */
SC.bodyels = el => {
  el.innerHTML = shell('What the body is made of', '<div class="sc-stage"></div>',
    '<div class="seg sc-seg" role="group" aria-label="Count"><button type="button" data-m="mass">By mass</button><button type="button" data-m="atoms">By number of atoms</button></div>');
  el.querySelector('.sc-tl').remove();
  const stage = el.querySelector('.sc-stage'), cap = el.querySelector('.sc-cap');
  const NAMES = { O: 'oxygen', C: 'carbon', H: 'hydrogen', N: 'nitrogen', Ca: 'calcium', P: 'phosphorus' };
  const S = { mode: 'mass', top: 'O' };
  const draw = () => {
    const d = S.mode === 'mass' ? BODY_MASS : bodyAtoms(), rows = Object.entries(d).sort((a, b) => b[1] - a[1]);
    S.top = rows[0][0];
    let s = '';
    rows.forEach(([k, v], i) => {
      const y = 12 + i * 26, w = v / 70 * 200;
      s += `<text x="8" y="${y + 13}" font-size="12" font-weight="700">${k}</text><rect x="36" y="${y}" width="${w.toFixed(1)}" height="18" rx="4" fill="${k === 'H' ? '#c6dcf1' : k === 'O' ? '#f4c7c3' : '#d3dbe2'}" class="sc-bar"/><text x="${40 + w}" y="${y + 13}" font-size="11">${v}% ${NAMES[k]}</text>`;
    });
    stage.innerHTML = frameSVG('0 0 300 166', s, `The body ${S.mode === 'mass' ? 'by mass' : 'by number of atoms'}: ${NAMES[S.top]} first`);
    el.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === S.mode)));
    cap.textContent = S.mode === 'mass' ? 'By mass, about 99% of the body is these six elements, oxygen first (mostly in water). Source: OpenStax Anatomy and Physiology.'
      : 'By number of atoms, hydrogen comes first: its atoms are the lightest, so 9.5% of the mass is a great many atoms. (Worked out here from the mass figures, for these six elements.)';
  };
  el.querySelector('.sc-seg').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { S.mode = b.dataset.m; draw(); } });
  draw();
  return { state: () => ({ mode: S.mode, top: S.top }), set: o => { if (o.mode) { S.mode = o.mode; draw(); } } };
};

export const sceneNames = () => Object.keys(SC);
/* release 6 and later add their scenes here, with the same helpers */
export const register = (name, fn) => { SC[name] = fn; };
export { timeline, shell, frameSVG, lerp, seg, ease };
export function init() {
  const mo = new MutationObserver(() => mountAll(document));
  mo.observe(document.body, { childList: true, subtree: true });
  mountAll(document);
}
