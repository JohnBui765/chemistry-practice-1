/* The periodic table: one cell per element on a stage you can pinch, drag and zoom (as the map is in Map Learning).
   "All 118" shows the whole table; "First 20" shows hydrogen to calcium large, the part the first lessons use.
   Tapping a cell opens its card, unless the cell is too small to hit safely: then the table zooms in there first. */
import { CATS, EL } from '../engine/elements.js';
import { $, $$, esc, reduced, toast } from './ui.js';
import { EUSE, loadWords } from './words.js';

const U = { all: 40, 20: 64 }, GAP = 3, PAD = 16;
let span = 'all', family = null, view = { x: 0, y: 0, k: 1 }, size = { w: 0, h: 0 };
let byUse = false;             /* elements-v6: colour each cell by the template of its most common use */
let handler = null;            /* practice mode: a function(element) that takes over taps */
let onOpen = null;             /* the card opener (card.js) */
export const setOpener = fn => { onOpen = fn; };
export const tableSpan = () => span;
export const tableByUse = () => byUse;
const tOf = z => (EUSE ? EUSE.el[z - 1].t : '');

/* where a cell goes, in grid units */
function place(e) {
  if (span === '20') return { x: e.g <= 2 ? e.g : e.g - 10, y: e.y };
  return { x: e.x, y: e.y > 7 ? e.y - .5 : e.y };
}
const shown = e => span === 'all' || e.z <= 20;

export function render() {
  const g = $('#grid'), u = U[span], big = span === '20';
  let h = '';
  const cols = big ? 8 : 18, rows = big ? 4 : 9.5;
  const left = 18, top = 18;
  size = { w: left + cols * (u + GAP) + PAD, h: top + rows * (u + GAP) + PAD };
  g.style.width = size.w + 'px'; g.style.height = size.h + 'px';
  /* group and period numbers */
  const groups = big ? [1, 2, 13, 14, 15, 16, 17, 18] : Array.from({ length: 18 }, (_, i) => i + 1);
  groups.forEach((n, i) => { h += `<div class="label${big ? ' big' : ''}" style="left:${left + i * (u + GAP)}px;top:4px;width:${u}px">${n}</div>`; });
  for (let p = 1; p <= (big ? 4 : 7); p++) h += `<div class="label${big ? ' big' : ''}" style="left:2px;top:${top + (p - 1) * (u + GAP) + u / 2 - 5}px;width:12px">${p}</div>`;
  if (!big) {
    h += `<div class="legend" style="left:${left}px;top:${top + 7.5 * (u + GAP) + u / 2 - 5}px;width:${3 * (u + GAP)}px">Lanthanides</div>`;
    h += `<div class="legend" style="left:${left}px;top:${top + 8.5 * (u + GAP) + u / 2 - 5}px;width:${3 * (u + GAP)}px">Actinides</div>`;
  }
  EL.filter(shown).forEach(e => {
    const p = place(e);
    h += `<button type="button" class="cell ${byUse && EUSE ? 'u-' + tOf(e.z) : 'c-' + e.cat}${big ? ' big' : ''}" data-z="${e.z}" style="left:${left + (p.x - 1) * (u + GAP)}px;top:${top + (p.y - 1) * (u + GAP)}px;width:${u}px;height:${u}px"` +
      ` aria-label="${esc(e.n)}, ${e.z}"><span class="z">${e.z}</span><span class="sy">${esc(e.s)}</span><span class="nm">${esc(e.n)}</span></button>`;
  });
  g.innerHTML = h;
  applyFamily();
  fit();
}
export function setSpan(s) {
  span = s;
  $$('[data-span]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.span === s)));
  render();
}

/* ---------- family chips ---------- */
function chips() {
  const toggle = `<button type="button" class="chip usechip" data-byuse="${byUse ? 0 : 1}" aria-pressed="${byUse}">${byUse ? 'Colour by family' : 'Colour by use'}</button>`;
  $('#chips').innerHTML = toggle + `<button type="button" class="chip" data-fam="" aria-pressed="true">All</button>` +
    (byUse && EUSE ? Object.entries(EUSE.meta.templates).map(([id, en]) => `<button type="button" class="chip" data-fam="${id}" aria-pressed="false"><i class="u-${id}"></i>${esc(en)}</button>`).join('')
      : CATS.map(([id, en]) => `<button type="button" class="chip" data-fam="${id}" aria-pressed="false"><i class="c-${id}"></i>${esc(en)}</button>`).join(''));
}
export function setByUse(on) {
  const go = () => { byUse = !!on; family = null; chips(); render(); };
  if (on && !EUSE) { toast('Loading the uses…'); loadWords().then(go, () => toast('The uses couldn’t load. Open Elements once while online.')); } else go();
}
export function setFamily(f) {
  family = f || null;
  $$('#chips .chip').forEach(c => c.setAttribute('aria-pressed', String((c.dataset.fam || null) === family)));
  applyFamily();
}
function applyFamily() { $$('#grid .cell').forEach(c => { const e = EL[c.dataset.z - 1]; c.classList.toggle('dim', !!family && (byUse ? tOf(e.z) : e.cat) !== family); }); }
export const cellOf = z => document.querySelector(`#grid .cell[data-z="${z}"]`);
export function mark(z, cls, on) { const c = cellOf(z); if (c) c.classList.toggle(cls, on !== false); }
export function clearMarks() { $$('#grid .cell').forEach(c => c.classList.remove('pick', 'hl', 'ok', 'bad', 'found')); }
export function setHandler(fn) { handler = fn; }

/* ---------- zoom and pan ---------- */
function stageBox() { const s = $('#stage'); return { w: s.clientWidth, h: s.clientHeight }; }
function apply(animate) {
  const g = $('#grid');
  g.style.transition = animate && !reduced() ? 'transform .3s cubic-bezier(.2,.9,.25,1)' : 'none';
  g.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.k})`;
}
function clamp() {
  const b = stageBox(), w = size.w * view.k, h = size.h * view.k;
  view.x = w <= b.w ? (b.w - w) / 2 : Math.min(0, Math.max(b.w - w, view.x));
  const top = $('#slip').hidden ? 0 : Math.min(150, b.h * .3);
  view.y = h <= b.h - top ? top + (b.h - top - h) / 2 : Math.min(top, Math.max(b.h - h, view.y));
}
export const fitScale = () => { const b = stageBox(); return Math.min(b.w / size.w, b.h / size.h) || 1; };
export function fit(animate) { view.k = fitScale(); clamp(); apply(animate); const t = $('#tblTip'); if (t) t.hidden = U[span] * view.k >= 30 || !$('#slip').hidden; }
function zoomAt(k, cx, cy, animate) {
  const min = fitScale(), max = Math.max(3.2, min * 4);
  k = Math.min(max, Math.max(min, k));
  view.x = cx - (cx - view.x) * (k / view.k);
  view.y = cy - (cy - view.y) * (k / view.k);
  view.k = k; clamp(); apply(animate);
}
export const zoomState = () => ({ k: view.k, fit: fitScale() });

function pointerSetup() {
  const st = $('#stage'), pts = new Map();
  let start = null, moved = false, lastTap = 0;
  const rel = ev => { const r = st.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  st.addEventListener('pointerdown', ev => {
    st.setPointerCapture && st.setPointerCapture(ev.pointerId);
    pts.set(ev.pointerId, rel(ev));
    moved = false;
    start = { view: Object.assign({}, view), pts: new Map(pts), cell: ev.target.closest('.cell') };
  });
  st.addEventListener('pointermove', ev => {
    if (!pts.has(ev.pointerId)) return;
    pts.set(ev.pointerId, rel(ev));
    if (!start) return;
    const a = [...pts.values()], b = [...start.pts.values()];
    if (a.length >= 2 && b.length >= 2) {
      const d0 = Math.hypot(b[0].x - b[1].x, b[0].y - b[1].y), d1 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      const c0 = { x: (b[0].x + b[1].x) / 2, y: (b[0].y + b[1].y) / 2 }, c1 = { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 };
      view = Object.assign({}, start.view);
      zoomAt(start.view.k * d1 / (d0 || 1), c0.x, c0.y);
      view.x += c1.x - c0.x; view.y += c1.y - c0.y; clamp(); apply();
      moved = true;
    } else if (a.length === 1 && b.length === 1) {
      const dx = a[0].x - b[0].x, dy = a[0].y - b[0].y;
      if (moved || Math.hypot(dx, dy) > 8) {
        moved = true;
        view.x = start.view.x + dx; view.y = start.view.y + dy; clamp(); apply();
      }
    }
  });
  const end = ev => {
    if (!pts.has(ev.pointerId)) return;
    const p = pts.get(ev.pointerId);
    pts.delete(ev.pointerId);
    if (pts.size) { start = { view: Object.assign({}, view), pts: new Map(pts), cell: null }; return; }
    const s = start; start = null;
    if (moved || !s || ev.type === 'pointercancel') return;
    const now = performance.now(), dbl = now - lastTap < 300; lastTap = now;
    const cellPx = U[span] * view.k;
    if (s.cell) {
      if (cellPx < 30) { zoomAt(Math.max(view.k * 2.4, 34 / U[span]), p.x, p.y, false); snapLeft(); apply(true); return; }
      tap(EL[s.cell.dataset.z - 1], s.cell);
    } else if (dbl) zoomAt(view.k * 2, p.x, p.y, true);
  };
  st.addEventListener('pointerup', end);
  st.addEventListener('pointercancel', end);
  st.addEventListener('wheel', ev => {
    ev.preventDefault();
    const r = st.getBoundingClientRect();
    zoomAt(view.k * Math.exp(-ev.deltaY * (ev.ctrlKey ? .01 : .002)), ev.clientX - r.left, ev.clientY - r.top);
  }, { passive: false });
  /* keyboard: a focused cell opens with Enter or Space */
  st.addEventListener('keydown', ev => {
    const c = ev.target.closest && ev.target.closest('.cell');
    if (c && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); tap(EL[c.dataset.z - 1], c); }
  });
}
function tap(e, cell) {
  if (handler) { handler(e, cell); return; }
  clearMarks(); cell.classList.add('pick');
  if (onOpen) onOpen(e);
}
/* bring a cell into view (Find it, Name it): only if it is not already in full view, so a table that fits stays put */
export function focusCell(z) {
  const c = cellOf(z); if (!c) return;
  const r = c.getBoundingClientRect(), st = $('#stage').getBoundingClientRect(), slip = $('#slip');
  const top = slip.hidden ? st.top : Math.max(st.top, slip.getBoundingClientRect().bottom);
  if (r.left >= st.left && r.right <= st.right && r.top >= top && r.bottom <= st.bottom && r.width >= 24) return;
  const b = stageBox(), k = Math.max(view.k, Math.min(2, 46 / U[span]));
  const cx = (parseFloat(c.style.left) + U[span] / 2), cy = (parseFloat(c.style.top) + U[span] / 2);
  view.k = k; view.x = b.w / 2 - cx * k; view.y = b.h / 2 - cy * k;
  snapLeft(); apply(true);
}
/* after a zoom in to a cell, line the left edge up just before a column, so no cell (hydrogen, say) is left cut in half there */
function snapLeft() {
  clamp();
  const step = U[span] + GAP, x0 = parseFloat(cellOf(1).style.left) - GAP, gx = -view.x / view.k;
  if (gx <= 0) return;
  view.x = -Math.max(0, x0 + Math.floor((gx - x0) / step) * step) * view.k;
  clamp();
}

export function init() {
  chips();
  $('#chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; if (c.dataset.byuse != null) setByUse(c.dataset.byuse === '1'); else setFamily(c.dataset.fam); });
  $$('[data-span]').forEach(b => b.addEventListener('click', () => setSpan(b.dataset.span)));
  $('#zIn').addEventListener('click', () => { const b = stageBox(); zoomAt(view.k * 1.6, b.w / 2, b.h / 2, true); });
  $('#zOut').addEventListener('click', () => { const b = stageBox(); zoomAt(view.k / 1.6, b.w / 2, b.h / 2, true); });
  $('#zFit').addEventListener('click', () => fit(true));
  pointerSetup();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => fit(), 120); });
}
