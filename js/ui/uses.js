/* Uses: where six elements meet everyday life. Each page has what you can see at home, the uses, the equation read aloud,
   and a process diagram drawn like an IELTS Academic Writing Task 1 picture: numbered stages, inputs, outputs and conditions.
   Next step lights one stage and gives its sentence in the passive; Write about it is the Task 1 practice with a timer and a model. */
import { S, save } from '../engine/core.js';
import { sectionOf } from '../engine/words.js';
import { esc, pushView, reduced, toast } from './ui.js';
import { sceneHTML } from './scenes.js';
import { canSpeak, speak } from './voice.js';
import { BODY, MEET, USES, entriesHTML, practiseSection, whenWords, wireSpeak } from './words.js';

export const USE_ELS = [17, 13, 11, 26, 20, 7, 53];
export const pageFor = z => (USES ? USES.pages.find(p => p.els.includes(z)) : null);
export const BODY_ELS = [26, 30, 11, 19, 20, 15, 53, 9];
export const bodyFor = z => (BODY ? BODY.pages.find(p => p.els.includes(z)) : null);
/* a Uses page or an In the body page, by id */
const pageById = id => (USES && USES.pages.find(p => p.id === id)) || (BODY && BODY.pages.find(p => p.id === id)) || (MEET && MEET.pages.find(p => p.id === id)) || null;
/* every page on any shelf that is about element z, with the words its button on the element card starts with */
export function pagesFor(z) {
  const out = [];
  [[USES, 'Where you meet it'], [BODY, 'In your body'], [MEET, 'Where they meet']].forEach(([d, lead]) => { if (d) d.pages.filter(p => p.els.includes(z)).forEach(p => out.push([lead, p])); });
  return out;
}
export const MEET_ELS = [6, 7, 8, 11, 12, 20];

/* ---------- icons: a few strokes each, in a 32-unit box ---------- */
const I = {
  screen: 'M4 8h24M4 8v18h24V8M9 8v18M14 8v18M19 8v18M24 8v18',
  dose: 'M10 4h12v6l-3 3v13H13V13l-3-3zM13 18h6',
  stir: 'M6 12h20v12a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4zM16 4v16M12 20c2 2 6 2 8 0',
  settle: 'M5 8h22v18H5zM5 14h22M9 22h2M14 23h2M19 22h2M11 25h10',
  filter: 'M4 6h24l-9 11v9l-6 2V17z',
  house: 'M5 15 16 6l11 9M8 13v13h16V13M14 26v-7h4v7',
  mine: 'M4 26h24M7 26l6-10 4 5 3-4 5 9M20 6l6 6M23 9l-6 6',
  crush: 'M6 6h20v6H6zM16 12v4M8 20l3 3M14 22l2 3M20 20l2 4M24 23l1 2',
  pressure: 'M16 6a10 10 0 1 0 0.01 0zM16 16l5-5M10 22h12',
  crystal: 'M16 4l8 8-8 16-8-16zM8 12h16M16 4v24',
  heat: 'M16 4c5 6 9 10 9 16a9 9 0 0 1-18 0c0-4 2-7 4-9 1 3 2 4 4 5 0-5 0-8 1-12z',
  cell: 'M4 12h24v14H4zM10 4v14M22 4v14M7 22h18',
  roll: 'M5 10a5 5 0 1 0 0.01 0M5 20a5 5 0 1 0 0.01 0M10 15h18M16 12v6',
  field: 'M3 24h26M3 18h26M8 12h16M6 18l2 6M14 18v6M22 18l-2 6',
  sea: 'M3 12c3-3 6 3 9 0s6 3 9 0 6 3 8 0M3 19c3-3 6 3 9 0s6 3 9 0 6 3 8 0M3 26c3-3 6 3 9 0s6 3 9 0 6 3 8 0',
  sun: 'M16 10a6 6 0 1 0 0.01 0M16 2v4M16 26v4M2 16h4M26 16h4M6 6l3 3M23 23l3 3M26 6l-3 3M9 23l-3 3',
  rake: 'M4 28 22 10M18 6l8 8M20 4l8 8M18 6l-2 2M22 4l-2 2',
  pile: 'M3 26 13 10l4 5 3-3 9 14zM3 26h26',
  bag: 'M8 10h16l2 18H6zM12 10V7a4 4 0 0 1 8 0v3',
  plant: 'M5 28V12l6 4V12l6 4V8h6v20zM5 28h18M24 4v4',
  truck: 'M3 10h15v12H3zM18 14h6l4 4v4H18M8 25a2 2 0 1 0 0.01 0M23 25a2 2 0 1 0 0.01 0',
  air: 'M4 11h15a3 3 0 1 0-3-3M4 17h20a3 3 0 1 1-3 3M4 23h10',
  gas: 'M10 6h12v4l3 4v14H7V14l3-4zM10 18h12',
  furnace: 'M10 4h12l3 24H7zM12 18h8M14 28v-6h4v6M8 12h16',
  drop: 'M16 4c4 7 8 11 8 16a8 8 0 0 1-16 0c0-5 4-9 8-16z',
  quarry: 'M3 8h26l-4 6H7zM7 14l-2 6h22l-2-6M5 20l-2 6h26l-2-6',
  mill: 'M16 16m-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0M16 6v20M6 16h20',
  kiln: 'M3 14h26v8H3zM8 22l-2 6M24 22l2 6M29 18h-4M9 18h2M15 18h2',
  cool: 'M16 3v26M5 9l22 14M27 9 5 23M12 5l4 3 4-3M12 27l4-3 4 3',
  building: 'M7 28V6h18v22M4 28h24M11 10h3M18 10h3M11 15h3M18 15h3M11 20h3M18 20h3',
  reactor: 'M10 4h12v4H10zM8 8h16v20H8zM12 14h8M12 19h8M12 24h8',
  recycle: 'M9 12 14 5l4 6M21 6l3 7-7 1M24 19l-4 7-5-5M11 26H6l3-7',
  /* In the body (elements-v3) */
  plate: 'M16 9a8 8 0 1 0 0.01 0M16 4a13 13 0 1 0 0.01 0M3 6v8M6 6v8M3 10h3',
  stomach: 'M12 4v6c0 3-6 4-6 11a7 7 0 0 0 14 0c0-3 3-4 6-4M20 17c2 0 4-1 4-4',
  gut: 'M6 8h20a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h18a3 3 0 0 1 0 6H6',
  vessel: 'M3 11h26M3 21h26M8 16a2 2 0 1 0 0.01 0M16 16a2 2 0 1 0 0.01 0M24 16a2 2 0 1 0 0.01 0',
  bone: 'M9 9a3 3 0 1 1 4-1l7 7a3 3 0 1 1 1 4 3 3 0 1 1-4 1l-7-7a3 3 0 1 1-1-4z',
  rbc: 'M16 7c7 0 12 4 12 9s-5 9-12 9S4 21 4 16s5-9 12-9zM12 16c0-2 2-3 4-3s4 1 4 3-2 3-4 3-4-1-4-3z',
  lungs: 'M16 4v11M16 12l-4 3M16 12l4 3M11 9c-4 2-7 8-7 14 0 3 4 4 7 2l1-14M21 9c4 2 7 8 7 14 0 3-4 4-7 2l-1-14',
  muscle: 'M5 22c2-8 6-12 11-12 4 0 6 3 5 6l7 2M5 22c5 2 12 2 18-1M14 10l-2-5h-3',
  store: 'M5 12h22v14H5zM9 12V7h14v5M5 18h22',
  enzyme: 'M5 16a11 11 0 1 0 22 0 11 11 0 1 0-22 0M21 9l-5 7 5 7M13 16a2 2 0 1 0 0.01 0',
  /* Where they meet (elements-v4) */
  leaf: 'M6 26C6 12 14 5 27 5c0 13-7 21-21 21zM6 26 18 14',
  flame: 'M16 3c5 6 8 10 8 16a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 5 3 6-1-5 0-10 1-14z',
  kettle: 'M7 13h16l2 13H5zM10 13a6 6 0 0 1 12 0M25 16l4-3M13 6h6',
  soap: 'M5 14h22v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM10 10a2 2 0 1 0 0.01 0M17 7a3 3 0 1 0 0.01 0M23 10a1.5 1.5 0 1 0 0.01 0',
  tube: 'M12 3h8M13 3v20a3 3 0 0 0 6 0V3M13 15h6',
  person: 'M16 9a4 4 0 1 0 0.01 0M8 28c0-7 4-11 8-11s8 4 8 11',
  factory: 'M3 28V14l7 4v-4l7 4v-4l7 4V6h5v22zM3 28h26M8 23h3M15 23h3',
  tank: 'M7 8h18v18H7zM7 8a9 3 0 0 0 18 0M7 26a9 3 0 0 0 18 0',
  pipe: 'M3 12h18a6 6 0 0 1 6 6v10M3 20h14a2 2 0 0 1 2 2v6',
  car: 'M4 21v-5l3-6h16l4 6v5zM4 21h24M9 24a2 2 0 1 0 0.01 0M23 24a2 2 0 1 0 0.01 0M8 15h16',
  glass: 'M9 4h14l-2 22H11zM10 12h12',
  bottle: 'M13 3h6v5l3 4v16H10V12l3-4zM10 18h12',
  rock: 'M4 24l4-10 7-5 8 3 5 9-3 5H7z',
  tooth: 'M9 5c-4 0-5 4-4 8l2 13c1 3 4 3 5 0l2-7 2 7c1 3 4 3 5 0l2-13c1-4 0-8-4-8-2 0-3 1-4 1s-2-1-4-1z',
  pill: 'M6 20 18 8a5 5 0 0 1 7 7L13 27a5 5 0 0 1-7-7zM12 14l7 7',
  battery: 'M6 9h18v16H6zM11 5h8v4M11 15h8M15 11v8M11 21h8',
  chip: 'M9 9h14v14H9zM12 4v5M16 4v5M20 4v5M12 23v5M16 23v5M20 23v5M4 12h5M4 16h5M4 20h5M23 12h5M23 16h5M23 20h5',
  wire: 'M3 22c5 0 5-12 10-12s5 12 10 12 5-6 6-6',
  lamp: 'M16 4a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14zM12 26h8',
  shield: 'M16 4l11 4v7c0 7-5 11-11 13C10 26 5 22 5 15V8z',
  ship: 'M4 20h24l-4 7H8zM8 20v-6h14v6M14 14V7h4v7'
};
const icon = (k, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s / 32})"><path d="${I[k] || 'M16 6a10 10 0 1 0 0.01 0'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
/* break a label into lines of about n characters */
function wrap(t, n) {
  const out = []; let line = '';
  String(t).split(/\s+/).forEach(w => { if (line && (line + ' ' + w).length > n) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; });
  if (line) out.push(line);
  return out;
}
const tspans = (lines, x, y, dy, cls) => lines.map((l, i) => `<text x="${x}" y="${y + i * dy}" class="${cls}" text-anchor="middle">${esc(l)}</text>`).join('');

/* ---------- the diagram: a snake of numbered boxes, two columns on a phone and four on a wide screen ---------- */
/* Where they meet: which side of chemistry a stage is on (vô cơ inorganic, hữu cơ organic, or where they cross) */
const SIDE = { vo: [['vô cơ', 'sv']], huu: [['hữu cơ', 'sh']], both: [['vô cơ', 'sv'], ['hữu cơ', 'sh']] };
function sidePill(side, right, top) {
  const parts = SIDE[side] || [], w = 38;
  return parts.map(([t, c], i) => { const x = right - (parts.length - i) * (w + 2); return `<rect x="${x}" y="${top}" width="${w}" height="15" rx="7.5" class="${c}"/><text x="${x + w / 2}" y="${top + 11}" text-anchor="middle" class="dside">${t}</text>`; }).join('');
}
export function diagramSVG(d, cols, lit) {
  const W = 150, GX = 36, GY = 40, n = d.stages.length, rows = Math.ceil(n / cols);
  /* every box as tall as the fullest one needs */
  const lines = s => wrap(s.label, 18).length * 15 + ['in', 'out', 'cond'].reduce((a, k) => a + (s[k] ? wrap((k === 'out' ? '→ ' : '') + s[k], 22).length * 13 : 0), 0);
  const tagged = d.stages.some(st => st.side);
  const H = Math.max(104, 66 + Math.max(...d.stages.map(lines))) + (tagged ? 22 : 0);
  const pos = i => { const r = Math.floor(i / cols), c = i % cols, cc = r % 2 ? cols - 1 - c : c; return [cc * (W + GX), r * (H + GY)]; };
  const vw = cols * W + (cols - 1) * GX, vh = rows * H + (rows - 1) * GY;
  let arrows = '', boxes = '';
  const legs = [];   /* each arrow's ends, for the moving tokens */
  d.stages.forEach((s, i) => {
    const [x, y] = pos(i), on = lit == null || lit === i, now = lit === i;
    if (i + 1 < n) {
      const [x2, y2] = pos(i + 1);
      if (y2 === y) { const a = x2 > x ? [x + W + 4, x2 - 6] : [x - 4, x2 + W + 6]; arrows += `<line x1="${a[0]}" y1="${y + H / 2}" x2="${a[1]}" y2="${y + H / 2}" class="darr" marker-end="url(#dh)"/>`; legs[i] = [a[0], y + H / 2, a[1], y + H / 2]; }
      else { arrows += `<line x1="${x + W / 2}" y1="${y + H + 4}" x2="${x + W / 2}" y2="${y2 - 6}" class="darr" marker-end="url(#dh)"/>`; legs[i] = [x + W / 2, y + H + 4, x + W / 2, y2 - 6]; }
    }
    const lab = wrap(s.label, 18), extra = [];
    if (s.in) wrap(s.in, 22).forEach(l => extra.push(['din', l]));
    if (s.out) wrap('→ ' + s.out, 22).forEach(l => extra.push(['dout', l]));
    if (s.cond) wrap(s.cond, 22).forEach(l => extra.push(['dcond', l]));
    boxes += `<g class="dstage${on ? '' : ' dim'}${now ? ' now' : ''}" data-st="${i}"><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="14" class="dbox"/>` +
      (s.side ? sidePill(s.side, x + W - 8, y + H - 23) : '') +
      `<circle cx="${x + 16}" cy="${y + 16}" r="11" class="dnum"/><text x="${x + 16}" y="${y + 20.5}" text-anchor="middle" class="dnumt">${i + 1}</text>` +
      `<g class="dicon">${icon(s.icon, x + W / 2 - 17, y + 8, 34)}</g>` +
      tspans(lab, x + W / 2, y + 60, 15, 'dlab') +
      extra.slice(0, 5).map(([c, l], k) => `<text x="${x + W / 2}" y="${y + 62 + lab.length * 15 + k * 13}" text-anchor="middle" class="${c}">${esc(l)}</text>`).join('') + '</g>';
  });
  /* a stage that feeds back (the Haber process sends unreacted gas back to the reactor) */
  let back = d.stages.findIndex(s => s.back != null), to = back > -1 ? d.stages[back].back : -1;
  if (back < 0) { back = d.stages.findIndex(s => s.icon === 'recycle'); to = d.stages.findIndex(s => s.icon === 'reactor'); }
  if (back > -1 && to > -1 && to < back) {
    const [x1, y1] = pos(back), [x2, y2] = pos(to);
    /* both in the outside column: run the loop down the margin, clear of the boxes between; otherwise a curve */
    if (x1 === x2 && x1 === 0) arrows += `<path d="M${x1} ${y1 + H / 2} H${-20} V${y2 + H / 2} H${x2 - 6}" class="darr back" marker-end="url(#dh)"/>`;
    else if (x1 === x2 && x1 === vw - W) arrows += `<path d="M${x1 + W} ${y1 + H / 2} H${vw + 20} V${y2 + H / 2} H${x2 + W + 6}" class="darr back" marker-end="url(#dh)"/>`;
    else arrows += `<path d="M${x1 + W / 2} ${y1} C ${x1 + W / 2} ${y1 - GY}, ${x2 + W / 2} ${y2 + H + GY}, ${x2 + W / 2} ${y2 + H + 6}" class="darr back" marker-end="url(#dh)"/>`;
  }
 /* moving tokens on the arrow out of the lit stage: what it passes on travels to the next stage */
  if (lit != null && legs[lit]) {
    const [a, b, c, e] = legs[lit];
    arrows += [0, 1, 2].map(k => reduced()
      ? `<circle cx="${a + (c - a) * (k + 1) / 4}" cy="${b + (e - b) * (k + 1) / 4}" r="4" class="dtok"/>`
      : `<circle r="4" class="dtok"><animateMotion dur="1.5s" begin="-${(k * 0.5).toFixed(1)}s" repeatCount="indefinite" path="M${a} ${b}L${c} ${e}"/></circle>`).join('');
  }
  const m = back > -1 ? 28 : 6;
  return `<svg class="diagram" viewBox="${-m} -6 ${vw + 2 * m} ${vh + 12}" role="img" aria-label="${esc(d.title)}"><defs><marker id="dh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" class="dhead"/></marker></defs>${arrows}${boxes}</svg>`;
}
const colsNow = () => (innerWidth >= 700 ? 4 : 2);

/* ---------- the Uses shelf ---------- */
export function openUses() {
  whenWords(() => {
    const h = `<h1 style="margin-top:12px">Uses</h1><p class="small">Where six elements meet everyday life in Vietnam, each with a process diagram to describe, as in IELTS Academic Writing Task 1.</p><div class="card">` +
      USES.pages.map((p, i) => `<button type="button" class="item" data-use="${p.id}"><span class="dot">${i + 1}</span><span class="grow"><span class="t">${esc(p.title)}</span><br><span class="s">${esc(p.element)} · ${p.diagram.stages.length} stages${S.drafts[p.id] ? ' · draft saved' : ''}</span></span><span class="chev">›</span></button>`).join('') + '</div>';
    pushView('Uses', h, body => body.addEventListener('click', e => { const u = e.target.closest('[data-use]'); if (u) openUse(u.dataset.use); }));
  });
}

/* ---------- the In the body shelf: elements with clear, well-established roles ---------- */
export function openBody() {
  whenWords(() => {
    const h = `<h1 style="margin-top:12px">In the body</h1><p class="small">How elements work inside the human body, each with a scene to try and a process diagram to describe. These pages explain the chemistry. They are not medical advice.</p>${sceneHTML('bodyels')}<div class="card">` +
      BODY.pages.map((p, i) => `<button type="button" class="item" data-use="${p.id}"><span class="dot">${i + 1}</span><span class="grow"><span class="t">${esc(p.title)}</span><br><span class="s">${esc(p.element)} · ${p.scene ? 'live scene · ' : ''}${p.diagram.stages.length} stages${S.drafts[p.id] ? ' · draft saved' : ''}</span></span><span class="chev">›</span></button>`).join('') + '</div>';
    pushView('In the body', h, body => body.addEventListener('click', e => { const u = e.target.closest('[data-use]'); if (u) openUse(u.dataset.use); }));
  });
}

/* ---------- Where they meet: inorganic and organic chemistry in the same everyday process ---------- */
export function openMeet() {
  whenWords(() => {
    const h = `<h1 style="margin-top:12px">Where they meet</h1><p class="small">Inorganic chemistry (hoá học vô cơ) and organic chemistry (hoá học hữu cơ) in one everyday process. Each stage of a diagram shows which side it is on.</p><div class="card">` +
      MEET.pages.map((p, i) => `<button type="button" class="item" data-use="${p.id}"><span class="dot">${i + 1}</span><span class="grow"><span class="t">${esc(p.title)}</span><br><span class="s">${esc(p.element)} · ${p.diagram.stages.length} stages${S.drafts[p.id] ? ' · draft saved' : ''}</span></span><span class="chev">›</span></button>`).join('') + '</div>';
    pushView('Where they meet', h, body => body.addEventListener('click', e => { const u = e.target.closest('[data-use]'); if (u) openUse(u.dataset.use); }));
  });
}

/* ---------- one Uses page (or In the body or Where they meet page) ---------- */
export function openUse(id) {
  whenWords(() => {
    const p = pageById(id); if (!p) return;
    const sec = sectionOf(p.vocab);
    let lit = null;
    const say = canSpeak() ? `<button type="button" class="btn quiet" data-say="1">▶ Hear it</button>` : '';
    const h = `<h1 style="margin-top:12px">${esc(p.title)}</h1>${p.note ? `<div class="note body-note">${esc(p.note)}</div>` : ''}<p class="lede">${esc(p.hook)}</p>` +
      `<h2>What you can see at home</h2><div class="card">${p.observe.map(o => `<div class="item obs"><span class="grow"><span class="t">${esc(o.see)}</span><br><span class="s">${esc(o.why)}</span></span></div>`).join('')}</div>` +
      `<h2>${p.note ? 'What ' + esc(p.element.toLowerCase()) + ' does in the body' : 'Uses of ' + esc(p.element.toLowerCase())}</h2><ul class="points">${p.uses.map(u => `<li>${esc(u)}</li>`).join('')}</ul>` +
      (p.sides ? `<h2>Where the two sides meet</h2><p>${esc(p.sides)}</p>` : '') +
      (p.scene ? `<h2>In action</h2>${sceneHTML(p.scene, p.sceneArgs)}` : '') +
      `<h2>${p.equations && p.equations.length ? 'The equations' : 'The equation'}</h2><div class="eqlist">` + [p.equation].concat(p.equations || []).map((q, i) => `<div class="eqn"><p class="eq">${esc(q.text)}</p><p class="small">“${esc(q.say)}”</p>${canSpeak() ? `<button type="button" class="btn quiet" data-say="${i}">▶ Hear it</button>` : ''}</div>`).join('') + '</div>' +
      `<h2>${esc(p.diagram.title)}</h2><div class="dwrap" id="dwrap">${diagramSVG(p.diagram, colsNow(), null)}</div>` +
      (p.diagram.stages.some(s => s.side) ? '<p class="sidekey"><span><i class="sv"></i>vô cơ: inorganic</span><span><i class="sh"></i>hữu cơ: organic</span><span>both: where they cross</span></p>' : '') +
      `<p class="dcap" id="dcap" aria-live="polite">Tap Next step to go through the process one stage at a time.</p>` +
      `<div class="btnrow"><button type="button" class="btn" id="dPrev" disabled>‹ Back</button><button type="button" class="btn primary" id="dNext">Next step</button><button type="button" class="btn" id="dAll">Show all</button></div>` +
      `<div class="btnrow"><button type="button" class="btn primary" data-write="${p.id}">Write about it</button></div>` +
      (sec ? `<h2>Words for this page</h2>${entriesHTML(sec.words)}<div class="btnrow"><button type="button" class="btn" data-practise="${sec.id}">Practise these words</button></div>` : '') +
      `<h2>Sources</h2><p class="small">The facts on this page were checked against these pages; the sentences and the diagram were written for this app.</p><ul class="points small">${p.sources.map(s => `<li>${esc(s.name)}<br><span class="faint">${esc(s.url)}</span></li>`).join('')}</ul>`;
    pushView(p.element, h, body => {
      wireSpeak(body);
      const paint = () => {
        body.querySelector('#dwrap').innerHTML = diagramSVG(p.diagram, colsNow(), lit);
        body.querySelector('#dcap').innerHTML = lit == null ? 'All ' + p.diagram.stages.length + ' stages are shown. Tap a stage, or Next step, to read it.' : `<b>Stage ${lit + 1} of ${p.diagram.stages.length}: ${esc(p.diagram.stages[lit].label)}.</b> ${passiveHTML(p.diagram.stages[lit].caption)}`;
        body.querySelector('#dPrev').disabled = lit == null || lit === 0;
        body.querySelector('#dNext').textContent = lit === p.diagram.stages.length - 1 ? 'Start again' : 'Next step';
        const g = lit == null ? null : body.querySelector(`.dstage[data-st="${lit}"]`);
        if (g && g.scrollIntoView) g.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      };
      body.addEventListener('click', e => {
        const sy = e.target.closest('[data-say]'); if (sy) speak(([p.equation].concat(p.equations || []))[+sy.dataset.say || 0].say);
        if (e.target.id === 'dNext') { lit = lit == null || lit >= p.diagram.stages.length - 1 ? 0 : lit + 1; paint(); }
        if (e.target.id === 'dPrev' && lit > 0) { lit--; paint(); }
        if (e.target.id === 'dAll') { lit = null; paint(); }
        const st = e.target.closest('[data-st]'); if (st) { lit = +st.dataset.st; paint(); }
        const w = e.target.closest('[data-write]'); if (w) openWrite(w.dataset.write);
        const pr = e.target.closest('[data-practise]'); if (pr) practiseSection(pr.dataset.practise);
      });
    });
  });
}

/* ---------- the language of a process: sequencers and passives, marked in a caption or the model answer ---------- */
const SEQ = /\b(First(?:ly)?|To begin with|Then|Next|After that|Afterwards|Subsequently|Following this|Once|When|Finally|At the end|In the (?:first|next|final|last) stage|At this stage|Meanwhile|At the same time|Overall)\b/g;
const PASS = /\b((?:is|are|was|were|be|been|being|can be|must be)(?: then| also| first| later| finally| now)? (?:[a-z]+ed|made|sent|brought|taken|built|cast|ground|dug|fed|kept|left|put|held|shown|known|given|blown|spread|grown|sold|seen|driven|run|split|burnt|frozen|chosen|cut|thrown))\b/g;
export function passiveHTML(text) {
  return esc(text).replace(PASS, '<mark class="pv">$1</mark>').replace(SEQ, '<mark class="sq">$1</mark>');
}

/* ---------- Write about it: Task 1 practice ---------- */
const CHECKS = [
  ['intro', 'The first sentence says what the diagram shows, in your own words'],
  ['overview', 'An overview: how many stages, where the process begins and ends'],
  ['order', 'Every stage, in order'],
  ['seq', 'Sequencers: first, then, next, after that, finally'],
  ['passive', 'Passives: the ore is crushed, the water is filtered'],
  ['words', 'At least 150 words']
];
export const countWords = t => (String(t).trim().match(/[A-Za-zÀ-ỹ0-9][A-Za-zÀ-ỹ0-9'’-]*/g) || []).length;
let timer = 0;
export function openWrite(id) {
  const p = pageById(id), d = S.drafts[id] || { text: '', ticks: {} };
  const h = `<h1 style="margin-top:12px">Write about it</h1><p class="lede">${esc(p.task)}</p>` +
    `<div class="dwrap">${diagramSVG(p.diagram, colsNow(), null)}</div>` +
    `<div class="wbar"><span id="wCount" class="tab-num">0 words</span><span class="grow"></span><span id="wClock" class="tab-num">20:00</span><button type="button" class="btn quiet" id="wTime">Start 20 minutes</button></div>` +
    `<textarea id="wText" class="wtext" rows="14" placeholder="The diagram shows how…" spellcheck="true" lang="en-GB" aria-label="Your answer">${esc(d.text)}</textarea>` +
    `<p class="small" id="wSaved">${d.saved ? 'Saved on this device.' : 'Your answer is saved on this device as you type.'}</p>` +
    `<h2>Check your answer</h2><div class="card">${CHECKS.map(([k, t]) => `<label class="item chk"><input type="checkbox" data-tick="${k}"${d.ticks && d.ticks[k] ? ' checked' : ''}><span class="grow">${esc(t)}</span></label>`).join('')}</div>` +
    `<div class="btnrow"><button type="button" class="btn" id="wModel">Show a model answer</button><button type="button" class="btn" id="wCopy">Copy my answer</button></div><div id="wModelBox" hidden></div>`;
  pushView('Write about it', h, body => {
    const ta = body.querySelector('#wText'), cnt = body.querySelector('#wCount');
    const counted = () => { const n = countWords(ta.value); cnt.textContent = n + (n === 1 ? ' word' : ' words'); cnt.classList.toggle('ok', n >= 150); body.querySelector('[data-tick="words"]').checked = n >= 150; };
    let saveT = 0;
    const keep = () => {
      clearTimeout(saveT);
      saveT = setTimeout(() => {
        const ticks = {}; body.querySelectorAll('[data-tick]').forEach(c => { ticks[c.dataset.tick] = c.checked; });
        S.drafts[id] = { text: ta.value, ticks, saved: new Date().toISOString() }; save('drafts');
        body.querySelector('#wSaved').textContent = 'Saved on this device.';
      }, 400);
    };
    counted();
    ta.addEventListener('input', () => { counted(); keep(); });
    body.addEventListener('change', e => { if (e.target.dataset.tick) keep(); });
    body.addEventListener('click', e => {
      if (e.target.id === 'wTime') startClock(body);
      if (e.target.id === 'wModel') {
        const box = body.querySelector('#wModelBox'); box.hidden = !box.hidden;
        e.target.textContent = box.hidden ? 'Show a model answer' : 'Hide the model answer';
        if (!box.hidden) box.innerHTML = `<div class="model">${p.model.split(/\n\n+/).map(par => `<p>${passiveHTML(par)}</p>`).join('')}<p class="small">${countWords(p.model)} words · <mark class="sq">sequencers</mark> · <mark class="pv">passives</mark></p></div>`;
      }
      if (e.target.id === 'wCopy') {
        (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(ta.value) : Promise.reject(new Error('none')))
          .then(() => toast('Copied your answer.'), () => toast('Copying is not allowed here.'));
      }
    });
  }, { onLeave: () => { clearInterval(timer); timer = 0; } });
}
function startClock(body) {
  clearInterval(timer);
  const ends = Date.now() + 20 * 60000, clock = body.querySelector('#wClock'), btn = body.querySelector('#wTime');
  btn.textContent = 'Restart';
  const tick = () => {
    const left = Math.max(0, ends - Date.now()), m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
    if (!document.body.contains(clock)) { clearInterval(timer); return; }
    clock.textContent = m + ':' + String(s).padStart(2, '0');
    if (!left) { clearInterval(timer); clock.classList.add('bad'); toast('20 minutes are up. Check your answer against the list.'); }
  };
  tick(); timer = setInterval(tick, 500);
}
export function init() { /* the diagram is redrawn for the screen's width each time it changes (Next step, Show all) */ }
