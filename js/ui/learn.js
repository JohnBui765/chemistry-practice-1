/* Learn: the trail of zones (Drill's skills map), each lesson's page, and running its 20 questions. */
import { S, logRun, save, today } from '../engine/core.js';
import { CHECK_N, CHECK_PASS, LESSON, PASS, ZONES, checkQuestions, lessonQuestions } from '../engine/lessons.js';
import { srsUpdate } from '../engine/srs.js';
import { picHTML } from './atom.js';
import { startRun } from './run.js';
import { $, esc, onTab, openPage } from './ui.js';
import { openBody, openMeet, openUses } from './uses.js';
import { openAtWork } from './elemuses.js';
import { lessonWordsHTML, loadWords, openSayAloud, openWords, wireSpeak, wordsReady } from './words.js';
import { makeSheet } from './worksheets.js';

export const learned = id => !!(S.lessons[id] && S.lessons[id].mastered);
function row(l) {
  const r = S.lessons[l.id], done = learned(l.id);
  return `<button type="button" class="item" data-lesson="${l.id}"><span class="dot${done ? ' ok' : ''}">${done ? '✓' : ZONES.findIndex(z => z.id === l.zone) + 1}</span>` +
    `<span class="grow"><span class="t">${esc(l.name)}</span><br><span class="s">${r ? 'Best ' + r.best + ' / 20' : esc(l.idea)}</span></span><span class="chev">›</span></button>`;
}
export function paintLearn() {
  let h = '<p class="small">Nine zones, from the atom to the chemistry of the body. Some questions are hands-on: you do it in a live scene, then Check. Each lesson has an idea, a picture and 20 questions in four stages. 18 right means learned.</p>';
  ZONES.forEach((z, i) => {
    const ls = z.lessons.map(id => LESSON[id]), n = ls.filter(l => learned(l.id)).length, chk = S.lessons['check:' + z.id];
    h += `<div class="zone"><h2>${i + 1}. ${esc(z.name)} <span class="small">${esc(z.vi)}</span></h2><div class="card">` + ls.map(row).join('') +
      `<button type="button" class="item" data-check="${z.id}"><span class="dot${chk && chk.mastered ? ' ok' : ''}">★</span><span class="grow"><span class="t">Zone check</span><br>` +
      `<span class="s">${chk ? 'Best ' + chk.best + ' / ' + CHECK_N : CHECK_N + ' questions from all ' + ls.length + ' lessons · ' + n + ' of ' + ls.length + ' learned'}</span></span><span class="chev">›</span></button></div></div>`;
  });
  h += '<h2>Words and uses</h2><div class="card">' +
    '<button type="button" class="item" data-open="words"><span class="dot">Aa</span><span class="grow"><span class="t">Words</span><br><span class="s">Chemistry words with IPA and Vietnamese, by lesson</span></span><span class="chev">›</span></button>' +
    '<button type="button" class="item" data-open="say"><span class="dot">▶</span><span class="grow"><span class="t">Saying chemistry aloud</span><br><span class="s">How to read symbols, formulae, ions and equations</span></span><span class="chev">›</span></button>' +
    '<button type="button" class="item" data-open="uses"><span class="dot">⚙</span><span class="grow"><span class="t">Uses</span><br><span class="s">Six elements in everyday life, with process diagrams to describe</span></span><span class="chev">›</span></button>' +
    '<button type="button" class="item" data-open="body"><span class="dot">♥</span><span class="grow"><span class="t">In the body</span><br><span class="s">Iron, zinc, sodium and potassium, calcium, iodine and fluoride, in live scenes</span></span><span class="chev">›</span></button>' +
    '<button type="button" class="item" data-open="meet"><span class="dot">⇄</span><span class="grow"><span class="t">Where they meet</span><br><span class="s">Inorganic and organic chemistry in one everyday process</span></span><span class="chev">›</span></button>' +
    '<button type="button" class="item" data-open="atwork"><span class="dot">★</span><span class="grow"><span class="t">Every element at work</span><br><span class="s">The most common use of all 118 elements, 70 of them in live scenes</span></span><span class="chev">›</span></button></div>';
  h += '<h2>Printable tables</h2><div class="btnrow"><button type="button" class="btn" data-blank="first20">First 20 to fill in</button><button type="button" class="btn" data-blank="all">Blank table</button></div>';
  h += '<p class="small" style="margin-top:24px">Coming next: inorganic chemistry (hoá học vô cơ) and organic chemistry (hoá học hữu cơ).</p>';
  $('#learnBody').innerHTML = h;
}

export function openLesson(id) {
  const l = LESSON[id], r = S.lessons[id];
  $('#lessonBody').innerHTML = `<h1 style="margin-top:12px">${esc(l.name)}</h1><p class="lede">${esc(l.idea)}</p>` +
    (l.pic ? `<div class="pic">${picHTML(l.pic)}<div class="cap" style="flex-basis:100%">${esc(l.cap)}</div></div>` : '') +
    `<ul class="points">${l.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` +
    `<div class="btnrow"><button type="button" class="btn primary" data-go="${id}">Start · 20 questions</button></div>` +
    `<div class="btnrow"><button type="button" class="btn" data-sheet="${id}">Worksheet (PDF)</button></div>` +
    `<div id="lessonWords">${lessonWordsHTML(id)}</div>` +
    `<p class="small">${r ? 'Best ' + r.best + ' / 20 in ' + r.runs + (r.runs === 1 ? ' try' : ' tries') + (r.mastered ? ' · learned on ' + r.mastered : '') : 'Stages: key move, fill the step, whole questions, speed round.'}</p>`;
  openPage('lesson');
  $('#lesson .scroll').scrollTop = 0;
  if (!wordsReady()) loadWords().then(() => { if (!$('#lesson').hidden) $('#lessonWords').innerHTML = lessonWordsHTML(id); }, () => {});
}
function record(id, right, n, pass) {
  const r = S.lessons[id] || { best: 0, runs: 0 };
  r.best = Math.max(r.best, right); r.runs++;
  if (right >= pass && !r.mastered) r.mastered = today();
  S.lessons[id] = r;
  if (!id.startsWith('check:') && right >= pass) srsUpdate('lesson:' + id, true);
  save('lessons', 'srs');
  return r;
}
export function runLesson(id) {
  const l = LESSON[id];
  startRun({
    title: l.name, qs: lessonQuestions(id), showStage: true, again: () => lessonQuestions(id),
    onDone(right, n) {
      const was = learned(id); record(id, right, n, PASS); logRun('lesson', id, right, n);
      return right >= PASS ? (was ? 'Still learned.' : 'Learned! It will come back in Daily review to keep it fresh.') : `${PASS} right counts as learned. Look at the ones you missed and try again.`;
    },
    onClose: () => { paintLearn(); if (!$('#lesson').hidden) openLesson(id); }
  });
}
function runCheck(zid) {
  startRun({
    title: 'Zone check', qs: checkQuestions(zid), again: () => checkQuestions(zid),
    onDone(right, n) { record('check:' + zid, right, n, CHECK_PASS); logRun('check', zid, right, n); return right >= CHECK_PASS ? 'Zone passed.' : CHECK_PASS + ' right passes the zone.'; },
    onClose: paintLearn
  });
}

export function init() {
  onTab('learn', paintLearn);
  $('#learnBody').addEventListener('click', e => {
    const l = e.target.closest('[data-lesson]'); if (l) openLesson(l.dataset.lesson);
    const c = e.target.closest('[data-check]'); if (c) runCheck(c.dataset.check);
    const b = e.target.closest('[data-blank]'); if (b) makeSheet('table', b.dataset.blank);
    const o = e.target.closest('[data-open]'); if (o) ({ words: openWords, say: openSayAloud, uses: openUses, body: openBody, meet: openMeet, atwork: openAtWork })[o.dataset.open]();
  });
  wireSpeak($('#lessonBody'));
  $('#lessonBody').addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) runLesson(g.dataset.go);
    const s = e.target.closest('[data-sheet]'); if (s) makeSheet('lesson', s.dataset.sheet, s);
  });
}
