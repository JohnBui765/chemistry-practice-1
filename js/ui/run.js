/* A run of questions (a lesson's 20, a zone check, a review), as in Drill: number answers on the app's own keypad
   (the phone's keyboard never opens), choices as big buttons. A wrong answer shows the right one and why. */
import { STAGE_TAG } from '../engine/lessons.js';
import { picHTML } from './atom.js';
import { $, closePage, esc, haptic, openPage } from './ui.js';
import { meets } from '../engine/lessons-r5.js';
import { sceneHTML, sceneState } from './scenes.js';

let R = null;   /* { title, qs, i, typed, res: [{ ok, ms }], locked, onDone, shownAt } */
export const runState = () => (R ? { i: R.i, n: R.qs.length, q: R.qs[R.i] || null, typed: R.typed, locked: R.locked, done: R.done, res: R.res.slice() } : null);

export function startRun(opts) {
  R = Object.assign({ i: 0, typed: '', res: [], locked: false, done: false }, opts);
  $('#runTag').textContent = opts.title;
  openPage('run');
  show();
}
function show() {
  const q = R.qs[R.i];
  R.typed = ''; R.locked = false; R.shownAt = performance.now();
  $('#runCount').textContent = (R.i + 1) + ' / ' + R.qs.length;
  $('#runMeter').style.width = (R.i / R.qs.length * 100) + '%';
  $('#qPic').innerHTML = picHTML(q.pic ? Object.assign({ spin: false }, q.pic) : null);
  $('#qText').textContent = q.prompt;
  $('#qHint').textContent = (R.showStage && q.stage ? STAGE_TAG[q.stage] : '') + (q.hint ? (R.showStage && q.stage ? ' · ' : '') + q.hint : '');
  $('#qFb').className = 'feedback'; $('#qFb').innerHTML = '';
  if (q.kind === 'scene') {
    /* a hands-on question: do it in the live scene, then Check (scored by the scene's own state) */
    $('#qPic').innerHTML = sceneHTML(q.scene, q.args);
    $('#keypad').hidden = true;
    $('#qAns').innerHTML = '<button type="button" class="btn primary" id="sceneCheck">Check</button>';
  } else if (q.kind === 'num') {
    $('#qAns').innerHTML = `<div class="typed" id="typed" aria-live="polite"></div>`;
    drawPad(!!q.dec);
    $('#keypad').hidden = false;
  } else {
    $('#keypad').hidden = true;
    $('#qAns').innerHTML = q.choices.map((c, i) => `<button type="button" class="choice" data-i="${i}">${esc(c)}</button>`).join('');
  }
}
function key(k) {
  if (!R || R.locked || R.done) return;
  const q = R.qs[R.i]; if (q.kind !== 'num') return;
  if (k === 'del') R.typed = R.typed.slice(0, -1);
  else if (k === 'ok') { if (R.typed && R.typed !== '.') answer(+R.typed); return; }
  else if (k === '.') { if (q.dec && !R.typed.includes('.') && R.typed.length < 7) R.typed = (R.typed || '0') + '.'; }
  else if (R.typed.length < (q.dec ? 7 : 4)) R.typed += k;
  $('#typed').textContent = R.typed;
}
function answer(given) {
  const q = R.qs[R.i], ms = performance.now() - R.shownAt;
  /* a decimal answer allows its rounding (tol); every other answer must be exact */
  const ok = q.kind === 'num' ? Math.abs(given - q.answer) <= (q.tol || 0) + 1e-9 : q.kind === 'scene' ? given === true : given === q.answer;
  R.locked = true;
  R.res.push({ ok, ms, slow: ok && q.target && ms > q.target, q });
  haptic();
  const fb = $('#qFb');
  if (q.kind === 'num') $('#typed').classList.add(ok ? 'ok' : 'bad');
  else if (q.kind === 'scene') { const b = $('#sceneCheck'); if (b) { b.disabled = true; b.classList.add(ok ? 'ok' : 'bad'); } }
  else document.querySelectorAll('#qAns .choice').forEach(b => {
    const c = q.choices[b.dataset.i];
    if (c === q.answer) b.classList.add('ok'); else if (c === given) b.classList.add('bad');
    b.disabled = true;
  });
  if (ok) {
    fb.className = 'feedback ok';
    fb.textContent = q.target && ms > q.target ? 'Right. Now a little faster.' : 'Right.';
    R.next = setTimeout(next, q.target && ms > q.target ? 1200 : 650);
  } else {
    fb.className = 'feedback bad';
    fb.innerHTML = `${q.kind === 'scene' ? 'Not yet. It needs' : 'The answer is'} <b>${esc(q.answer)}</b>.${q.why ? ' ' + esc(q.why) : ''}<div class="btnrow"><button type="button" class="btn primary" id="nextBtn">Next</button></div>`;
    $('#nextBtn').focus({ preventScroll: true });
  }
  if (R.onAnswer) R.onAnswer(q, ok);
}
function next() {
  clearTimeout(R.next);
  R.i++;
  if (R.i >= R.qs.length) finish(); else show();
}
function finish() {
  R.done = true;
  const right = R.res.filter(r => r.ok).length, n = R.qs.length;
  $('#runMeter').style.width = '100%';
  $('#keypad').hidden = true;
  $('#qPic').innerHTML = ''; $('#qHint').textContent = '';
  $('#qText').innerHTML = `<div class="result"><b>${right} / ${n}</b></div>`;
  const verdict = R.onDone ? R.onDone(right, n, R.res) : '';
  $('#qAns').innerHTML = `<p class="center">${esc(verdict || '')}</p><div class="btnrow"><button type="button" class="btn" id="runAgain">Again</button><button type="button" class="btn primary" id="runBack">Done</button></div>`;
  $('#qFb').innerHTML = '';
}
export function quitRun() { if (R) clearTimeout(R.next); R = null; closePage('run'); }

/* the keypad: 0–9, delete and check; questions that need a decimal point (the mole) add "." and put check on its own row */
let padDec = null;
function drawPad(dec) {
  if (padDec === dec) return;
  padDec = dec;
  const keys = dec ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del', 'ok'] : ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
  $('#keypad').classList.toggle('dec', dec);
  $('#keypad').innerHTML = keys.map(k => `<button type="button" data-k="${k}"${k === 'ok' ? ' class="go"' : ''} aria-label="${k === 'del' ? 'Delete' : k === 'ok' ? 'Check' : k === '.' ? 'Decimal point' : k}">${k === 'del' ? '⌫' : k === 'ok' ? '✓' : k}</button>`).join('');
}
export function init() {
  const pad = $('#keypad');
  drawPad(false);
  pad.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) key(b.dataset.k); });
  $('#qAns').addEventListener('click', e => {
    if (e.target.id === 'sceneCheck' && R && !R.locked) { const q = R.qs[R.i]; answer(meets(q.goal, sceneState(document.querySelector('#qPic .scene')))); return; }
    const c = e.target.closest('.choice');
    if (c && R && !R.locked) answer(R.qs[R.i].choices[c.dataset.i]);
    if (e.target.id === 'runAgain' && R) { const o = R; startRun(Object.assign({}, o, { qs: o.again ? o.again() : o.qs, i: 0, typed: '', res: [], done: false })); }
    if (e.target.id === 'runBack') { const done = R && R.onClose; quitRun(); if (done) done(); }
  });
  $('#qFb').addEventListener('click', e => { if (e.target.id === 'nextBtn') next(); });
  $('#runQuit').addEventListener('click', () => { const done = R && R.onClose; quitRun(); if (done) done(); });
  addEventListener('keydown', ev => {
    if (!R || $('#run').hidden) return;
    if (R.locked && !R.done && (ev.key === 'Enter' || ev.key === ' ') && $('#nextBtn')) { ev.preventDefault(); next(); return; }
    const q = R.qs[R.i]; if (!q || R.done) return;
    if (q.kind === 'num') {
      if (/^\d$/.test(ev.key)) key(ev.key);
      else if (ev.key === '.' || ev.key === ',') key('.');
      else if (ev.key === 'Backspace') key('del');
      else if (ev.key === 'Enter') key('ok');
    } else if (/^[1-4]$/.test(ev.key) && !R.locked && q.choices[+ev.key - 1]) answer(q.choices[+ev.key - 1]);
  });
}
