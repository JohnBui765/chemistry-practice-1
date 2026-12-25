/* Words: the vocabulary sections, as in Drill's SAT vocabulary, in the owner's entry format
   "N. term (pos) /IPA/: English definition | Vietnamese definition", shown exactly as written,
   with a speaker for the term, a note line under it where there is one, search, and practice on the spaced boxes. */
import { S, logRun, save } from '../engine/core.js';
import { LESSON } from '../engine/lessons.js';
import { srsUpdate } from '../engine/srs.js';
import { SECTIONS, lessonWords, searchWords, sectionOf, sectionQuestions, setWords, wordByKey } from '../engine/words.js';
import { startRun } from './run.js';
import { $, esc, pushView, toast } from './ui.js';
import { canSpeak, speak } from './voice.js';

/* ---------- the data files, fetched the first time they are needed and kept offline by the service worker ---------- */
export let SAY = null, USES = null, BODY = null, MEET = null, EUSE = null;
let loading = null;
export function loadWords() {
  if (!loading) {
    const get = (u, t) => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return t ? r.text() : r.json(); });
    loading = Promise.all([get('data/vocabulary.txt', 1), get('data/say.json'), get('data/uses.json'), get('data/body.json'), get('data/meet.json'), get('data/element-uses.json')])
      .then(([v, s, u, b, m, eu]) => { setWords(v); SAY = s; USES = u; BODY = b; MEET = m; EUSE = eu; })
      .catch(e => { loading = null; throw e; });
  }
  return loading;
}
export const wordsReady = () => SECTIONS.length > 0;
/* open a screen once the data is in; a short message if it cannot load */
export function whenWords(fn) {
  if (wordsReady()) { fn(); return; }
  toast('Loading the word lists…');
  loadWords().then(fn, () => toast('The word lists couldn’t load. Open Elements once while online.'));
}

const speakBtn = (text, label) => (canSpeak() ? `<button type="button" class="say sm" data-speak="${esc(text)}" aria-label="${esc(label || 'Say ' + text)}">` +
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg></button>' : '');
/* one entry: the owner's line as written, then its note */
export function entryHTML(w, from) {
  return `<div class="went" data-key="${esc(w.key)}"><div class="wrow"><p class="wl" lang="en-GB">${esc(w.line)}</p>${speakBtn(w.term.replace(/\bsth\b/g, 'something').replace(/\bsb\b/g, 'somebody'))}</div>` +
    (w.note ? `<p class="wn">${esc(w.note)}</p>` : '') + (w.unsure ? '<p class="wn">Still to be checked.</p>' : '') + (from ? `<p class="wn">${esc(from)}</p>` : '') + '</div>';
}
export const entriesHTML = ws => `<div class="card wcard">${ws.map(w => entryHTML(w)).join('')}</div>`;
function wireSpeak(body) {
  body.addEventListener('click', e => { const b = e.target.closest('[data-speak]'); if (b) speak(b.dataset.speak); });
}
const GROUPS = [['Lessons', ['atom', 'shells', 'table', 'subshells', 'ionic', 'covalent', 'equations', 'moles', 'bodyzone']], ['Describing a process', ['process']], ['Uses in everyday life', ['water', 'aluminium', 'salt', 'iron', 'cement', 'fertiliser']], ['In the body', ['ironbody', 'zincbody', 'nakb', 'calcium', 'iodine', 'fluoride']], ['Where they meet', ['photo', 'nitrogen', 'soap', 'cooker']], ['Every element at work', ['uflow', 'ualloy', 'ubattery', 'ucatalyst', 'umade']]];

/* ---------- the Words screen: search, then the sections ---------- */
export function openWords() {
  whenWords(() => {
    let h = `<h1 style="margin-top:12px">Words</h1><p class="small">Chemistry words in English with British IPA and Vietnamese, by lesson. Tap the speaker to hear a word.</p>` +
      `<input class="search" id="wq" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Search English or Vietnamese" aria-label="Search the words">` +
      `<div id="whits"></div><div id="wsecs">`;
    GROUPS.forEach(([g, ids]) => {
      h += `<h2>${esc(g)}</h2><div class="card">` + ids.map(id => sectionOf(id)).filter(Boolean).map(s =>
        `<button type="button" class="item" data-sec="${s.id}"><span class="grow"><span class="t">${esc(s.name)}</span><br><span class="s">${s.words.length} words · ${esc(s.vi)}</span></span><span class="chev">›</span></button>`).join('') + '</div>';
    });
    h += `<h2>Reading chemistry aloud</h2><div class="card"><button type="button" class="item" data-sayit="1"><span class="grow"><span class="t">Saying chemistry aloud</span><br><span class="s">Symbols, formulae, ions and equations, word by word</span></span><span class="chev">›</span></button></div></div>`;
    pushView('Words', h, body => {
      wireSpeak(body);
      const q = body.querySelector('#wq');
      q.addEventListener('input', () => {
        const hits = searchWords(q.value), on = !!q.value.trim();
        body.querySelector('#wsecs').hidden = on;
        body.querySelector('#whits').innerHTML = !on ? '' : hits.length
          ? `<div class="card wcard">${hits.map(w => entryHTML(w, sectionOf(w.sec).name)).join('')}</div>`
          : '<p class="small">No match. Try fewer letters, or Vietnamese without accents.</p>';
      });
      q.addEventListener('keydown', e => { if (e.key === 'Enter') q.blur(); });
      body.addEventListener('click', e => {
        const s = e.target.closest('[data-sec]'); if (s) openSection(s.dataset.sec);
        if (e.target.closest('[data-sayit]')) openSayAloud();
      });
    });
  });
}

/* ---------- a section: its words grouped by lesson, then Practise and Copy ---------- */
export function openSection(id) {
  whenWords(() => {
    const s = sectionOf(id);
    let h = `<h1 style="margin-top:12px">${esc(s.name)}</h1><p class="small">${esc(s.vi)} · ${s.words.length} words</p>` +
      `<div class="btnrow"><button type="button" class="btn primary" data-practise="${s.id}">Practise these words</button><button type="button" class="btn" data-copy="${s.id}">Copy the list</button></div>`;
    const lessons = [...new Set(s.words.map(w => w.lesson))];
    lessons.forEach(l => {
      if (l && LESSON[l]) h += `<h3>${esc(LESSON[l].name)}</h3>`;
      h += entriesHTML(s.words.filter(w => w.lesson === l));
    });
    pushView(s.name, h, body => {
      wireSpeak(body);
      body.addEventListener('click', e => {
        const p = e.target.closest('[data-practise]'); if (p) practiseSection(p.dataset.practise);
        const c = e.target.closest('[data-copy]'); if (c) copySection(c.dataset.copy);
      });
    });
  });
}
/* the list as plain lines, ready to paste into a handout */
export function sectionText(id) {
  const s = sectionOf(id);
  return s.name + '\n' + s.words.map(w => w.line).join('\n');
}
function copySection(id) {
  const t = sectionText(id);
  (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject(new Error('no clipboard')))
    .then(() => toast('Copied ' + sectionOf(id).words.length + ' words. Paste them into a handout.'), () => toast('Copying is not allowed here.'));
}
export function practiseSection(id) {
  const s = sectionOf(id);
  startRun({
    title: s.name, qs: sectionQuestions(id, 12), again: () => sectionQuestions(id, 12),
    onAnswer(q, ok) { if (q.srs) srsUpdate(q.srs, ok); },
    onDone(right, n) { save('srs'); logRun('words', id, right, n); return 'These words now come back in Daily review: the ones you missed tomorrow, the others later.'; }
  });
}
/* one word on its own page (from an element card's label) */
export function openWord(key) {
  whenWords(() => { const w = wordByKey(key); if (w) pushView(sectionOf(w.sec).name, entriesHTML([w]) + `<div class="btnrow"><button type="button" class="btn" data-sec="${w.sec}">All ${esc(sectionOf(w.sec).name.toLowerCase())} words</button></div>`, body => { wireSpeak(body); body.addEventListener('click', e => { const s = e.target.closest('[data-sec]'); if (s) openSection(s.dataset.sec); }); }); });
}
export function lessonWordsHTML(id) {
  if (!wordsReady()) return '';
  const ws = lessonWords(id);
  return ws.length ? `<h2>Words in this lesson</h2>${entriesHTML(ws)}` : '';
}
export { wireSpeak };

/* ---------- Saying chemistry aloud (as Drill's How to say it): each written form, how it is said, its sounds ---------- */
export function openSayAloud() {
  whenWords(() => {
    let h = `<h1 style="margin-top:12px">Saying chemistry aloud</h1><p class="small">How symbols, formulae, ions and equations are read in British English, with the sounds in IPA and the mistakes to avoid.</p>`;
    SAY.groups.forEach(g => {
      h += `<h2>${esc(g.name)}</h2><div class="card wcard">` + g.items.map(it =>
        `<div class="went"><div class="wrow"><p class="sayshow">${esc(it.show)}</p><span class="grow"><span class="t">“${esc(it.say)}”</span><br><span class="s">${esc(it.ipa)} · ${esc(it.vi)}</span>` +
        (it.note ? `<br><span class="s">${esc(it.note)}</span>` : '') + `</span>${speakBtn(it.say)}</div></div>`).join('') + '</div>';
      if (g.fixes && g.fixes.length) h += `<div class="fixes">${g.fixes.map(f => `<p><span class="no">${esc(f[0])}</span> <span class="yes">${esc(f[1])}</span>${f[2] ? `<span class="s"> · ${esc(f[2])}</span>` : ''}</p>`).join('')}</div>`;
    });
    pushView('Saying it aloud', h, wireSpeak);
  });
}
export function init() { /* the lists load in the background once the app is up (main.js) */ }
export { S };
