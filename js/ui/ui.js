/* Small shared helpers for the screens: lookups, escaping, tabs, pages, toast. */
export const $ = s => document.querySelector(s);
export const $$ = s => Array.from(document.querySelectorAll(s));
/* every piece of text that goes into innerHTML goes through esc() */
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const fmtNum = n => (typeof n === 'number' ? n.toLocaleString('en-GB') : n);

let toastT = 0;
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}

/* ---------- tabs ---------- */
const onShow = {};
export function onTab(name, fn) { onShow[name] = fn; }
export let tabNow = 'table';
export function showTab(name) {
  tabNow = name;
  $$('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + name));
  if (onShow[name]) onShow[name]();
}

/* ---------- full-screen pages over the tabs (a lesson, a run) ---------- */
export function openPage(id) { $('#' + id).hidden = false; }
export function closePage(id) { $('#' + id).hidden = true; }

/* ---------- a stack of simple pages (Words, a section, Saying it aloud, a Uses page, Write about it) ----------
   pushView(title, html, wire): wire(body) adds the page's own events; Back returns to the page before. */
const stack = [];
export function pushView(title, html, wire, opts) {
  stack.push({ title, html, wire, opts: opts || {} });
  showTop();
  $('#pgScroll').scrollTop = 0;
}
export function replaceView(title, html, wire) { stack.pop(); pushView(title, html, wire); }
function showTop() {
  const v = stack[stack.length - 1], pg = $('#pg');
  if (!v) { pg.hidden = true; return; }
  pg.hidden = false;
  $('#pgTitle').textContent = v.title;
  $('#pgBack').textContent = '‹ ' + (stack.length > 1 ? stack[stack.length - 2].title : 'Back');
  const body = $('#pgBody');
  body.innerHTML = v.html;
  if (v.wire) v.wire(body);
}
export function popView() { const v = stack.pop(); if (v && v.opts.onLeave) v.opts.onLeave(); showTop(); }
export function closeViews() { while (stack.length) popView(); }
export const viewDepth = () => stack.length;

export function haptic() { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* none */ } }

export function init() {
  $$('.tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) closePage(c.dataset.close); });
  $('#pgBack').addEventListener('click', popView);
}
