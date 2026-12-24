/* Practice: Map Learning's games, played on the periodic table — Find it, Name it, Neighbours and Sprint —
   and Daily review, which brings back what is due (element names and learned lessons) on Drill's spaced boxes. */
import { S, logRun, pick, save, shuffle } from '../engine/core.js';
import { BY, EL, matchName, neighbours } from '../engine/elements.js';
import { LESSON, reviewQuestions } from '../engine/lessons.js';
import { due, srsUpdate } from '../engine/srs.js';
import { closeCard } from './card.js';
import { startRun } from './run.js';
import { clearMarks, focusCell, fit, mark, setFamily, setHandler, setSpan, tableSpan } from './table.js';
import { $, esc, onTab, showTab, toast } from './ui.js';
import { speak } from './voice.js';
import { wordByKey, wordQuestion } from '../engine/words.js';
import { loadWords, wordsReady } from './words.js';

const SCOPES = { first20: ['First 20', e => e.z <= 20], main: ['Main groups', e => e.g && (e.g <= 2 || e.g >= 13)], all: ['All 118', () => true] };
const MODES = {
  find: ['Find it', 'A name appears; tap its cell. 10 elements.'],
  name: ['Name it', 'A cell lights up; type its name in English (or Vietnamese). 10 elements.'],
  neigh: ['Neighbours', 'Tap every cell that touches the lit one: left, right, above, below. 5 elements.'],
  sprint: ['Sprint', 'Find as many as you can in 60 seconds.']
};
let G = null;   /* the game being played */
export const gameState = () => (G ? { mode: G.mode, target: G.target ? G.target.z : null, i: G.i, n: G.n, score: G.score, found: G.found ? [...G.found] : null, over: !!G.over } : null);

export function paintPractice() {
  const sc = S.cfg.scope, dueN = reviewItems().length;
  let h = `<div class="card"><button type="button" class="item" id="pReview"><span class="dot${dueN ? '' : ' ok'}">${dueN || '✓'}</span><span class="grow"><span class="t">Daily review</span><br>` +
    `<span class="s">${dueN ? dueN + ' due today' : 'Nothing due today'}</span></span><span class="chev">›</span></button></div>`;
  h += `<h2>Games on the table</h2><div class="seg" role="group" aria-label="Which elements">` +
    Object.entries(SCOPES).map(([id, [nm]]) => `<button type="button" data-scope="${id}" aria-pressed="${id === sc}">${nm}</button>`).join('') + '</div>';
  h += '<div class="card">' + Object.entries(MODES).map(([id, [nm, d]]) => {
    const b = S.bests[id + ':' + sc];
    return `<button type="button" class="item" data-mode="${id}"><span class="grow"><span class="t">${nm}</span><br><span class="s">${esc(d)}</span></span>` +
      `${b != null ? `<span class="badge">Best ${b}</span>` : ''}<span class="chev">›</span></button>`;
  }).join('') + '</div>';
  $('#practiceBody').innerHTML = h;
}

/* ---------- the games ---------- */
const pool = () => EL.filter(SCOPES[S.cfg.scope][1]);
/* the cells touching e as the table is drawn now (First 20 closes the gap between groups 2 and 13) */
function nbrs(e) {
  if (tableSpan() === 'all') return neighbours(e);
  const cx = o => (o.g <= 2 ? o.g : o.g - 10), small = EL.filter(o => o.z <= 20);
  return small.filter(o => (o.y === e.y && Math.abs(cx(o) - cx(e)) === 1) || (cx(o) === cx(e) && Math.abs(o.y - e.y) === 1));
}
function begin(mode) {
  closeCard();
  setSpan(S.cfg.scope === 'first20' ? '20' : 'all');
  setFamily(null);
  showTab('table');
  const n = mode === 'neigh' ? 5 : mode === 'sprint' ? 999 : 10;
  const list = shuffle(pool());
  G = { mode, list, i: 0, n: Math.min(n, list.length), score: 0, misses: 0 };
  if (mode === 'sprint') { G.ends = performance.now() + 60000; G.tick = setInterval(sprintTick, 250); }
  $('#slip').hidden = false;
  $('#slipTag').textContent = MODES[mode][0] + ' · ' + SCOPES[S.cfg.scope][0];
  setHandler(onTap);
  fit();
  next();
}
function next() {
  clearMarks();
  if (G.mode !== 'sprint' && G.i >= G.n) return end();
  if (G.mode === 'sprint' && G.i >= G.list.length) G.list = G.list.concat(shuffle(pool()));
  G.target = G.list[G.i];
  G.wrong = 0; G.found = new Set();
  const t = G.target;
  $('#slipMore').innerHTML = '';
  if (G.mode === 'find' || G.mode === 'sprint') $('#slipQ').textContent = 'Find ' + t.n;
  else if (G.mode === 'name') {
    $('#slipQ').textContent = 'Name the lit element';
    $('#slipMore').innerHTML = `<form id="nameForm" autocomplete="off"><input id="nameIn" type="text" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Its name" aria-label="Its name"><button class="btn primary" type="submit">Check</button></form><div class="fb" id="nameFb"></div>`;
    mark(t.z, 'hl'); focusCell(t.z);
    setTimeout(() => { const i = $('#nameIn'); if (i) i.focus({ preventScroll: true }); }, 50);
  } else {
    const need = nbrs(t);
    G.need = need;
    $('#slipQ').textContent = `Tap the ${need.length} neighbours of ${t.n}`;
    mark(t.z, 'hl');
  }
  score();
}
function score() {
  $('#slipScore').textContent = G.mode === 'sprint' ? `${G.score} found · ${Math.max(0, Math.ceil((G.ends - performance.now()) / 1000))} s left` : `${G.i + 1} of ${G.n} · ${G.score} right`;
}
function sprintTick() { if (!G || G.mode !== 'sprint') return; if (performance.now() >= G.ends) end(); else score(); }
function onTap(e, cell) {
  if (!G || G.over || G.busy) return;
  const t = G.target;
  if (G.mode === 'find' || G.mode === 'sprint') {
    const ok = e.z === t.z;
    srsUpdate('find:' + t.z, ok);
    if (ok) { cell.classList.add('ok'); G.score++; G.i++; G.busy = true; setTimeout(() => { G.busy = false; if (!G.over) next(); }, 350); }
    else {
      cell.classList.remove('bad'); void cell.offsetWidth; cell.classList.add('bad');
      mark(t.z, 'hl'); focusCell(t.z); G.i++; G.busy = true;
      $('#slipMore').innerHTML = `<div class="fb bad">That is ${esc(e.n)}. ${esc(t.n)} is lit.</div>`;
      setTimeout(() => { G.busy = false; if (!G.over) next(); }, 1300);
    }
  } else if (G.mode === 'neigh') {
    if (G.need.some(o => o.z === e.z)) {
      if (!G.found.has(e.z)) { G.found.add(e.z); cell.classList.add('found'); }
      if (G.found.size === G.need.length) {
        if (!G.wrong) G.score++;
        G.i++; G.busy = true; setTimeout(() => { G.busy = false; if (!G.over) next(); }, 600);
      }
    } else if (e.z !== t.z) {
      G.wrong++;
      cell.classList.remove('bad'); void cell.offsetWidth; cell.classList.add('bad');
      if (G.wrong >= 3) {
        G.need.forEach(o => mark(o.z, 'found'));
        $('#slipMore').innerHTML = `<div class="fb bad">Its neighbours are ${esc(G.need.map(o => o.n).join(', '))}.</div>`;
        G.i++; G.busy = true; setTimeout(() => { G.busy = false; if (!G.over) next(); }, 1800);
      }
    }
    score();
  }
}
function checkName(ev) {
  ev.preventDefault();
  if (!G || G.busy) return;
  const val = $('#nameIn').value, got = matchName(val), t = G.target, fb = $('#nameFb');
  if (!val.trim()) return;
  const ok = !!got && got.z === t.z && val.trim().toLowerCase() !== t.s.toLowerCase();
  srsUpdate('name:' + t.z, ok);
  if (ok) { fb.className = 'fb ok'; fb.textContent = 'Right: ' + t.n; mark(t.z, 'ok'); G.score++; }
  else {
    fb.className = 'fb bad';
    fb.textContent = (got && got.z === t.z ? 'That is its symbol. ' : '') + `It is ${t.n} ${t.ipa}`;
    speak(t.n);
  }
  G.i++; G.busy = true;
  setTimeout(() => { G.busy = false; if (G && !G.over) next(); }, ok ? 700 : 2200);
}
function end() {
  if (!G || G.over) return;
  G.over = true;
  clearInterval(G.tick);
  const key = G.mode + ':' + S.cfg.scope, best = S.bests[key], out = G.mode === 'sprint' ? G.score : G.score;
  const isBest = best == null || out > best;
  if (isBest) S.bests[key] = out;
  save('bests', 'srs');
  logRun('game', G.mode, out, G.mode === 'sprint' ? out : G.n);
  $('#slipQ').textContent = G.mode === 'sprint' ? `${out} found in 60 seconds` : `${out} / ${G.n}`;
  $('#slipMore').innerHTML = `<div class="small">${isBest && best != null ? 'A new best!' : best != null ? 'Best ' + best : ''}</div><div class="btnrow"><button type="button" class="btn" id="gAgain">Again</button><button type="button" class="btn primary" id="gDone">Done</button></div>`;
  $('#slipScore').textContent = '';
  clearMarks();
}
export function stopGame() {
  if (!G) return;
  clearInterval(G.tick);
  G = null;
  setHandler(null);
  clearMarks();
  $('#slip').hidden = true;
  fit(true);
}

/* ---------- Daily review: element names and learned lessons that are due, as one run of questions ---------- */
/* word: items count only once the word lists are in (they load in the background at start-up) */
function reviewItems() { return due('find:').concat(due('name:'), due('lesson:'), wordsReady() ? due('word:').filter(k => wordByKey(k)) : []); }
function elementQ(key) {
  const [kind, zs] = key.split(':'), e = BY(+zs);
  const others = shuffle(EL.filter(o => o.z !== e.z && Math.abs(o.z - e.z) < 12)).slice(0, 3);
  const q = kind === 'name'
    ? { kind: 'choice', prompt: 'Which element is this?', answer: e.n, choices: shuffle([e.n].concat(others.map(o => o.n))), pic: { t: 'tile', z: e.z } }
    : { kind: 'choice', prompt: `What is the symbol for ${e.n.toLowerCase()}?`, answer: e.s, choices: shuffle([e.s].concat(others.map(o => o.s))) };
  return Object.assign(q, { srs: key, why: `${e.n}: ${e.s}, element ${e.z}.` });
}
function startReview() {
  const items = reviewItems().slice(0, 24);
  if (!items.length) { toast('Nothing is due today. Play Find it or Name it, or learn a lesson, to fill your review.'); return; }
  const qs = [];
  items.forEach(k => {
    if (k.startsWith('word:')) qs.push(wordQuestion(wordByKey(k)));
    else if (k.startsWith('lesson:')) { const id = k.slice(7); if (LESSON[id]) reviewQuestions(id, 2).forEach(q => qs.push(Object.assign(q, { srs: k }))); }
    else qs.push(elementQ(k));
  });
  const res = {};
  startRun({
    title: 'Daily review', qs: shuffle(qs),
    onAnswer(q, ok) { if (q.srs) res[q.srs] = (res[q.srs] !== false) && ok; },
    onDone(right, n) { Object.entries(res).forEach(([k, ok]) => srsUpdate(k, ok)); save('srs'); logRun('review', '', right, n); return 'What you got right comes back later; what you missed comes back tomorrow.'; },
    onClose: paintPractice
  });
}

export function init() {
  onTab('practice', () => { paintPractice(); if (!wordsReady()) loadWords().then(paintPractice, () => {}); });
  onTab('table', () => {});
  $('#practiceBody').addEventListener('click', e => {
    const s = e.target.closest('[data-scope]'); if (s) { S.cfg.scope = s.dataset.scope; save('cfg'); paintPractice(); }
    const m = e.target.closest('[data-mode]'); if (m) begin(m.dataset.mode);
    if (e.target.closest('#pReview')) startReview();
  });
  $('#slipStop').addEventListener('click', () => { stopGame(); showTab('practice'); });
  $('#slip').addEventListener('submit', e => { if (e.target.id === 'nameForm') checkName(e); });
  $('#slip').addEventListener('click', e => {
    if (e.target.id === 'gAgain') { const m = G.mode; stopGame(); begin(m); }
    if (e.target.id === 'gDone') { stopGame(); showTab('practice'); }
  });
}
export { pick };
