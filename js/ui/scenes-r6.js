/* Live scenes for Every element at work (elements-v6): one scene per template, fed with each element's own data from
   data/element-uses.json. Factory flow (20 elements), alloy mixer (15), battery (4), catalyst (5), made not mined (26).
   Same engine as the body scenes: Play, Step, a slider; Reduce Motion steps; state() for questions and tests, set() for tests. */
import { BY } from '../engine/elements.js';
import { esc, reduced } from './ui.js';
import { ease, frameSVG, lerp, register, seg, shell, timeline } from './scenes.js';
import { diagramSVG } from './uses.js';
import { EUSE } from './words.js';

const U = z => (EUSE ? EUSE.el[z - 1] : null);
const missing = (el, z) => { el.innerHTML = '<p class="small">This scene needs the word lists. Open Elements once while online.</p>'; return { state: () => ({ z, missing: true }), set() {} }; };
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : '');

/* ============ Factory flow: a short process diagram, one stage at a time, with tokens on the arrows ============ */
function flow(el, a) {
  const u = U(a.z); if (!u || !u.flow) return missing(el, a.z);
  const f = u.flow, n = f.stages.length;
  el.innerHTML = shell(f.title, '<div class="sc-stage dwrap"></div>' +
    (f.equation ? `<div class="eqn"><p class="eq">${esc(f.equation.text)}</p><p class="small">“${esc(f.equation.say)}”</p></div>` : ''));
  const stage = el.querySelector('.sc-stage'), capEl = el.querySelector('.sc-cap');
  const S = { lit: 0, t: 0 };
  const cols = () => (innerWidth >= 700 ? Math.min(4, n) : 2);
  const draw = t => {
    S.t = t; S.lit = Math.min(n - 1, Math.floor(t * n));
    stage.innerHTML = diagramSVG({ title: f.title, stages: f.stages }, cols(), S.lit);
    capEl.innerHTML = `<b>Stage ${S.lit + 1} of ${n}: ${esc(f.stages[S.lit].label)}.</b> ${esc(f.stages[S.lit].caption)}`;
  };
  const steps = f.stages.map((_, i) => (i + 0.5) / n);
  const T = timeline(el, { dur: 1600 * n, steps, onT: draw });
  T.go(steps[0]);
  stage.addEventListener('click', e => { const g = e.target.closest('[data-st]'); if (g) T.go((+g.dataset.st + 0.5) / n); });
  return { state: () => ({ z: a.z, lit: S.lit, stages: n }), set: o => { if ('lit' in o) T.go((o.lit + 0.5) / n); } };
}

/* ============ Alloy mixer: add foreign atoms to a metal and push: do the layers still slide? ============ */
function alloy(el, a) {
  const u = U(a.z); if (!u || !u.alloy) return missing(el, a.z);
  const al = u.alloy, p = al.pct || {};
  const top = p.max || p.min, maxS = top ? Math.max(1, Math.ceil(top * 1.5 * 10) / 10) : 20;
  const step = maxS <= 2 ? 0.05 : maxS <= 10 ? 0.5 : 1;
  el.innerHTML = shell(cap(al.alloy_name), '<div class="sc-stage"></div>',
    `<label class="sc-row">${esc(cap(al.added.split(/,| or /)[0]))} <input type="range" class="sc-pct" min="0" max="${maxS}" step="${step}" value="0" aria-label="Per cent of ${esc(al.added)}"><span class="sc-pv tab-num"></span></label>` +
    '<div class="btnrow"><button type="button" class="btn primary sc-push">Push the layers</button></div>');
  const stage = el.querySelector('.sc-stage'), capEl = el.querySelector('.sc-cap'); el.querySelector('.sc-tl').hidden = true;
  const COLS = 9, ROWS = 5, N = COLS * ROWS;
  /* which lattice places take a foreign atom first: a fixed spread, so the picture is the same every time */
  const order = Array.from({ length: N }, (_, i) => i).sort((x, y) => ((x * 37) % N) - ((y * 37) % N));
  const S = { pct: 0, foreign: 0, pushed: false, slid: false, shift: 0 };
  const hostSym = (al.host.match(/^(\w+)/) || [, ''])[1], addSym = al.added.split(/,| or /)[0].trim();
  const sym = name => { const e = [...Array(118)].map((_, i) => BY(i + 1)).find(x => x.n.toLowerCase() === name.toLowerCase()); return e ? e.s : name.slice(0, 2); };
  const hs = sym(hostSym === 'iron' ? 'iron' : hostSym), as = sym(addSym);
  const draw = () => {
    const f = new Set(order.slice(0, S.foreign));
    let s = '';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, dx = r < 2 ? S.shift * 30 : 0, x = 24 + c * 30 + dx, y = 22 + r * 28, isF = f.has(i);
      s += `<circle cx="${x}" cy="${y}" r="${isF ? 15 : 13}" fill="${isF ? 'var(--peach, #f6c9a8)' : 'var(--c-transition, #d9e4ec)'}" stroke="rgba(31,43,51,.35)"/><text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="9" font-weight="${isF ? 700 : 400}">${isF ? esc(as) : esc(hs)}</text>`;
    }
    s += `<path d="M6 64H294" stroke="#8a969c" stroke-dasharray="3 3"/>`;
    const strong = S.foreign ? Math.min(1, 0.45 + 0.12 * S.foreign) : 0.3;
    s += `<text x="6" y="168" font-size="11">strength</text><rect x="62" y="159" width="200" height="10" rx="5" fill="#e4eaee"/><rect x="62" y="159" width="${200 * strong}" height="10" rx="5" fill="#23824d"/>`;
    stage.innerHTML = frameSVG('0 0 300 176', s, `${al.host} with ${S.pct}% ${al.added}: ${S.foreign} foreign atoms in the picture`);
    el.querySelector('.sc-pv').textContent = S.pct + '%';
    const real = p.text ? `In ${al.alloy_name}: ${p.text}. ` : 'No source we read gives the usual amount, so the slider is for exploring. ';
    capEl.textContent = !S.pushed ? real + `Add ${al.added}, then push the top two layers along the dashed line.`
      : S.slid ? `Pure ${al.host.replace(/ \(.*\)/, '')}: the layers slide over each other easily, so it bends and dents.`
      : `The ${addSym} atoms jam the layers, so they cannot slide far: the metal is ${al.gain && al.gain.length ? al.gain.join(' and ').replace('heat', 'heat-resistant').replace('corrosion', 'rust-resistant').replace('strength', 'stronger').replace('hardness', 'harder').replace('lightness', 'still light') : 'changed'}. ${al.why ? cap(al.why) + '.' : ''} Used for ${al.product}.`;
  };
  const setPct = v => { S.pct = Math.round(v * 100) / 100; S.foreign = S.pct > 0 ? Math.max(1, Math.round(S.pct / 100 * N)) : 0; S.pushed = false; S.shift = 0; S.slid = false; el.querySelector('.sc-pct').value = S.pct; draw(); };
  let raf = 0;
  const push = () => {
    S.pushed = true; S.slid = S.foreign === 0;
    const to = S.slid ? 1 : Math.max(0.12, 0.45 - 0.08 * S.foreign);
    if (reduced()) { S.shift = to; draw(); return; }
    const t0 = performance.now();
    const fr = now => { if (!el.isConnected) return; const k = Math.min(1, (now - t0) / 700); S.shift = to * ease(k); draw(); if (k < 1) raf = requestAnimationFrame(fr); };
    cancelAnimationFrame(raf); raf = requestAnimationFrame(fr);
  };
  el.querySelector('.sc-pct').addEventListener('input', e => setPct(+e.target.value));
  el.querySelector('.sc-push').addEventListener('click', push);
  setPct(0);
  return { state: () => ({ z: a.z, pct: S.pct, foreign: S.foreign, pushed: S.pushed, slid: S.slid, pinned: S.pushed && !S.slid }),
    set: o => { if ('pct' in o) setPct(o.pct); if (o.push) { S.pushed = true; S.slid = S.foreign === 0; S.shift = S.slid ? 1 : 0.2; draw(); } } };
}

/* ============ Battery: use it (discharge) or charge it: ions cross inside, electrons go round the wire ============ */
function battery(el, a) {
  const u = U(a.z); if (!u || !u.battery) return missing(el, a.z);
  const b = u.battery;
  el.innerHTML = shell(cap(b.cell) + `, about ${b.volts} V`, '<div class="sc-stage"></div>',
    '<div class="seg sc-seg" role="group" aria-label="Use or charge"><button type="button" data-mode="use">Use it</button><button type="button" data-mode="charge">Charge it</button></div>');
  const stage = el.querySelector('.sc-stage'), capEl = el.querySelector('.sc-cap');
  const S = { mode: 'use', t: 0, level: 1, lit: false };
  const ion = b.ion.split(' and ')[0];
  const draw = t => {
    S.t = t; S.level = S.mode === 'use' ? 1 - t : t; S.lit = S.mode === 'use' && t > 0 && t < 1;
    const fwd = S.mode === 'use';
    let s = `<rect x="30" y="60" width="220" height="90" rx="8" fill="#f2f6f8" stroke="rgba(31,43,51,.35)"/>` +
      `<rect x="44" y="70" width="40" height="70" rx="4" fill="#d3dbe2"/><rect x="196" y="70" width="40" height="70" rx="4" fill="#e7dcf3"/>` +
      `<text x="64" y="164" text-anchor="middle" font-size="9">− ${esc(b.anode.split(' (')[0])}</text><text x="216" y="164" text-anchor="middle" font-size="9">+ ${esc(b.cathode.split(' (')[0].split(';')[0])}</text>` +
      `<text x="140" y="146" text-anchor="middle" font-size="9" fill="#5b6870">${esc(b.electrolyte.split(' (')[0])}</text>` +
      `<path d="M64 60V24H216V60" fill="none" stroke="#5b6870" stroke-width="2"/>` +
      `<circle cx="140" cy="24" r="12" fill="${S.lit ? '#ffd43b' : (S.mode === 'charge' ? '#fffdf8' : '#fffdf8')}" stroke="#1f2b33"/><text x="140" y="28" text-anchor="middle" font-size="8">${S.mode === 'charge' ? 'plug' : 'lamp'}</text>`;
    for (let i = 0; i < 4; i++) {
      const k = (t * 3 + i / 4) % 1, x = fwd ? lerp(88, 192, k) : lerp(192, 88, k);
      if (t > 0 && t < 1) s += `<text x="${x}" y="${92 + i * 12}" text-anchor="middle" font-size="10" font-weight="700" fill="#1d6a98">${esc(ion)}</text>`;
      const q = (t * 3 + i / 4) % 1, path = fwd ? [[64, 60 - q * 36], [64 + q * 152, 24], [216, 24 + q * 36]] : [[216, 60 - q * 36], [216 - q * 152, 24], [64, 24 + q * 36]];
      const seg3 = q < 1 / 3 ? 0 : q < 2 / 3 ? 1 : 2, pt = path[seg3];
      if (t > 0 && t < 1) s += `<text x="${seg3 === 1 ? pt[0] : pt[0] + 6}" y="${seg3 === 1 ? 18 : pt[1]}" font-size="9" fill="#a55a10" font-weight="700">e⁻</text>`;
    }
    s += `<text x="270" y="74" text-anchor="end" font-size="9">charge</text><rect x="256" y="80" width="14" height="60" rx="3" fill="#e4eaee"/><rect x="256" y="${80 + 60 * (1 - S.level)}" width="14" height="${60 * S.level}" rx="3" fill="#23824d"/>`;
    stage.innerHTML = frameSVG('0 0 280 172', s, `${b.cell}: ${S.mode === 'use' ? 'in use' : 'charging'}, ${Math.round(S.level * 100)}% charged`);
    el.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.mode === S.mode)));
    capEl.textContent = (S.mode === 'use'
      ? `In use: ${ion} ions move through the ${b.electrolyte.split(' (')[0]}, and electrons flow round the wire through the lamp.`
      : 'Charging: the plug pushes electrons back, and the ions move back the other way, ready to be used again.') + ` ${cap(b.element_role)}. Found in ${b.where}.`;
  };
  const T = timeline(el, { dur: 3000, steps: [0.5, 1], onT: draw });
  const setMode = m => { S.mode = m; T.go(0); };
  el.querySelector('.sc-seg').addEventListener('click', e => { const x = e.target.closest('[data-mode]'); if (x) setMode(x.dataset.mode); });
  return { state: () => ({ z: a.z, mode: S.mode, t: S.t, level: Math.round(S.level * 100) / 100, lit: S.lit }),
    set: o => { if (o.mode) setMode(o.mode); if ('t' in o) T.go(o.t); } };
}

/* ============ Catalyst surface: molecules land on the metal, change, and leave ============ */
function catalyst(el, a) {
  const u = U(a.z); if (!u || !u.catalyst) return missing(el, a.z);
  const c = u.catalyst, sy = BY(a.z).s;
  el.innerHTML = shell(`${cap(c.where)}: ${c.reaction}`, '<div class="sc-stage"></div>',
    `<div class="seg sc-seg" role="group" aria-label="Catalyst"><button type="button" data-cat="1">With ${esc(BY(a.z).n.toLowerCase())}</button><button type="button" data-cat="0">Without</button></div>`);
  const stage = el.querySelector('.sc-stage'), capEl = el.querySelector('.sc-cap');
  const S = { t: 0, catalyst: true, converted: 0 };
  let last = 0;
  const draw = t => {
    S.t = t;
    if (S.catalyst && t >= 0.6 && last < 0.6) S.converted++;
    last = t;
    let s = '';
    for (let i = 0; i < 9; i++) s += `<circle cx="${22 + i * 30}" cy="128" r="13" fill="#d3dbe2" stroke="rgba(31,43,51,.35)"/><text x="${22 + i * 30}" y="132" text-anchor="middle" font-size="10" font-weight="700">${esc(sy)}</text>`;
    s += `<text x="272" y="158" text-anchor="end" font-size="10" fill="#5b6870">${esc(BY(a.z).n.toLowerCase())} surface</text>`;
    const R = c.reactants, P = c.products;
    if (S.catalyst) {
      const land = ease(seg(t, 0, 0.35)), leave = ease(seg(t, 0.6, 1));
      if (t < 0.6) R.forEach((m, i) => { const x0 = 30 + i * 200 / Math.max(1, R.length - 1 || 1), x1 = 110 + i * 60; s += `<text x="${lerp(R.length > 1 ? x0 : 140, x1, land)}" y="${lerp(26, 106, land)}" text-anchor="middle" font-size="12" font-weight="700" fill="${i ? '#1d6a98' : '#1f2b33'}">${esc(m)}</text>`; });
      else P.forEach((m, i) => { const x1 = 110 + i * 60; s += `<text x="${lerp(x1, 40 + i * 200 / Math.max(1, P.length - 1 || 1), leave)}" y="${lerp(106, 26, leave)}" text-anchor="middle" font-size="12" font-weight="700" fill="#23824d">${esc(m)}</text>`; });
      if (t > 0.35 && t < 0.6) s += `<text x="140" y="70" text-anchor="middle" font-size="11" fill="#23824d">bonds break and form on the surface</text>`;
    } else R.forEach((m, i) => { s += `<text x="${50 + i * 120 + Math.sin(t * 7 + i) * 10}" y="${40 + i * 6}" font-size="12" font-weight="700">${esc(m)}</text>`; });
    s += `<text x="8" y="158" font-size="11" font-weight="700">${S.converted} reacted</text>`;
    stage.innerHTML = frameSVG('0 0 280 166', s, `${c.where}: ${S.converted} reactions on the ${BY(a.z).n} surface`);
    el.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', String((x.dataset.cat === '1') === S.catalyst)));
    capEl.textContent = S.catalyst ? `The molecules stick to the metal, their bonds break and new ones form, and the products leave. The metal is not used up. ${cap(c.fact)}.`
      : 'Without the catalyst the same reaction is far too slow at this temperature, so almost nothing changes.';
  };
  const T = timeline(el, { dur: 2600, steps: [0.35, 0.6, 1], onT: draw, label: 'Play one reaction' });
  const setCat = on => { S.catalyst = on; last = 0; T.go(0); };
  el.querySelector('.sc-seg').addEventListener('click', e => { const x = e.target.closest('[data-cat]'); if (x) setCat(x.dataset.cat === '1'); });
  return { state: () => ({ z: a.z, catalyst: S.catalyst, converted: S.converted, t: S.t }),
    set: o => { if ('catalyst' in o) setCat(!!o.catalyst); for (let i = S.converted; i < (o.converted || 0); i++) { T.go(0); T.go(1); } } };
}

/* ============ Made, not mined: how the element is made, then the half-life clock ============ */
function made(el, a) {
  const u = U(a.z); if (!u || !u.made) return missing(el, a.z);
  const m = u.made, e = BY(a.z);
  const how = m.how === 'beam' ? `Made in an accelerator: ${m.beam} fired at ${m.target}` : m.how === 'reactor' ? `Made in a nuclear reactor from ${m.target}` : `Found in nature, made as ${m.chain_from || 'uranium'} decays`;
  el.innerHTML = shell(how, '<div class="sc-stage"></div>',
    '<div class="btnrow"><button type="button" class="btn sc-half">Wait one half-life</button><button type="button" class="btn quiet sc-again">Start again</button></div>');
  const stage = el.querySelector('.sc-stage'), capEl = el.querySelector('.sc-cap');
  const N0 = 16, S = { t: 0, formed: false, halves: 0, left: N0 };
  const short = x => esc(String(x || '').replace(/ \(.*\)/, ''));
  const draw = t => {
    S.t = t; S.formed = t >= 0.7;
    let s = '';
    if (m.how === 'beam') {
      for (let i = 0; i < 4; i++) { const x = lerp(14 + i * 26, 142, ease(seg(t, i * 0.1, 0.45 + i * 0.1))); s += `<circle cx="${x}" cy="40" r="7" fill="#f6e98f" stroke="rgba(31,43,51,.4)"/>`; }
      s += `<text x="10" y="16" font-size="10" fill="#5b6870">beam: ${short(m.beam)}</text><rect x="146" y="18" width="14" height="46" fill="#d8c4ee" stroke="#8a969c"/><text x="153" y="78" text-anchor="middle" font-size="9">${short(m.target)}</text>`;
      if (t > 0.4) s += `<text x="10" y="70" font-size="9" fill="#5b6870">most hits make nothing</text>`;
    } else if (m.how === 'reactor') {
      s += `<rect x="10" y="14" width="150" height="56" rx="8" fill="#f2f6f8" stroke="#8a969c"/><text x="85" y="30" text-anchor="middle" font-size="9" fill="#5b6870">nuclear reactor</text><rect x="70" y="36" width="30" height="26" fill="#d8c4ee"/><text x="85" y="78" text-anchor="middle" font-size="9">${short(m.target)}</text>`;
      for (let i = 0; i < 5; i++) { const k = (t * 2 + i / 5) % 1; if (t > 0 && t < 0.7) s += `<circle cx="${lerp(14, 70, k)}" cy="${40 + i * 5}" r="2.5" fill="#1d6a98"/>`; }
      s += `<text x="20" y="66" font-size="8" fill="#1d6a98">neutrons</text>`;
    } else {
      s += `<text x="10" y="40" font-size="11" font-weight="700">${short(m.chain_from || 'uranium-238')}</text><path d="M110 36H160" stroke="#1d6a98" stroke-width="2" marker-end="url(#mh)"/><text x="135" y="28" text-anchor="middle" font-size="9" fill="#5b6870">many decays</text>`;
    }
    s += `<defs><marker id="mh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1d6a98"/></marker></defs>`;
    if (S.formed) s += `<circle cx="250" cy="44" r="20" fill="#e4eaee" stroke="#1f2b33"/><text x="250" y="49" text-anchor="middle" font-size="13" font-weight="700">${esc(e.s)}</text><text x="250" y="78" text-anchor="middle" font-size="9">${short(m.isotope)}</text>`;
    /* the half-life panel: a sample of 16 atoms; each half-life, half of them decay */
    s += `<text x="10" y="104" font-size="11" font-weight="700">Half-life: ${esc(m.half_life.text)}</text>`;
    for (let i = 0; i < N0; i++) { const x = 18 + i * 16, on = i < S.left; s += `<circle cx="${x}" cy="124" r="6" fill="${on ? '#e4eaee' : 'none'}" stroke="${on ? '#1f2b33' : '#c4ccd1'}" stroke-dasharray="${on ? '' : '2 2'}"/>`; }
    s += `<text x="10" y="150" font-size="10">${S.left} of ${N0} ${esc(e.s)} atoms left after ${S.halves} half-li${S.halves === 1 ? 'fe' : 'ves'}</text>`;
    if (m.decays_to) s += `<text x="10" y="166" font-size="10" fill="#5b6870">The rest became ${short(m.decays_to)}.</text>`;
    stage.innerHTML = frameSVG('0 0 290 174', s, `${e.n}: ${S.left} of ${N0} atoms left after ${S.halves} half-lives`);
    capEl.textContent = !S.formed ? `${how}. Tap Play.`
      : `${cap(m.amount || 'Only tiny amounts have been made')}. First made: ${m.first_made}. Scientists use it for ${m.research_use}. Tap Wait one half-life to see how fast it decays${m.decay_mode ? ' (' + m.decay_mode + ')' : ''}.`;
  };
  const T = timeline(el, { dur: 2600, steps: [0.45, 0.7, 1], onT: draw, label: m.how === 'beam' ? 'Fire the beam' : 'Play' });
  el.querySelector('.sc-half').addEventListener('click', () => { if (S.left > 0) { S.halves++; S.left = Math.floor(S.left / 2); } draw(Math.max(S.t, 0.7)); T.go(Math.max(S.t, 0.7)); });
  el.querySelector('.sc-again').addEventListener('click', () => { S.halves = 0; S.left = N0; T.go(0); });
  return { state: () => ({ z: a.z, formed: S.formed, halves: S.halves, left: S.left }),
    set: o => { if (o.formed) T.go(1); for (let i = S.halves; i < (o.halves || 0); i++) { S.halves++; S.left = Math.floor(S.left / 2); } draw(S.t); } };
}

export function init() {
  register('flow', flow); register('alloy', alloy); register('battery', battery); register('catalyst', catalyst); register('made', made);
}
