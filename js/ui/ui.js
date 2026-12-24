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

export function haptic() { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* none */ } }

export function init() {
  $$('.tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) closePage(c.dataset.close); });
}
