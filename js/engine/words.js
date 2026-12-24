/* The word lists (data/vocabulary.txt), in the owner's format. No DOM.
   A section starts with   # id · English name · Vietnamese name
   "@ lessonid" says the entries after it belong to that lesson.
   An entry is one line:   N. term (pos) /IPA/: English definition | Vietnamese definition
   "> note" right after an entry is its note. " [?]" at the end marks an entry still to be checked.
   The line is shown on screen exactly as written. */
import { pick, shuffle } from './core.js';

export let SECTIONS = [];
const BYKEY = {};
export const wordByKey = k => BYKEY[k];
export const sectionOf = id => SECTIONS.find(s => s.id === id);
export const ENTRY = /^(\d+)\.\s+(.+?)\s+\(([^)]+)\)\s+(\/[^/]+\/):\s+(.+?)\s+\|\s+(.+?)(\s+\[\?\])?$/;

/* problems: lines that break the pattern (the tests and the screen both use this) */
export function parseWords(text) {
  const secs = [], problems = [];
  let lesson = null, last = null;
  String(text).split('\n').forEach((raw, i) => {
    const l = raw.trim();
    if (!l) return;
    if (l[0] === '#') {
      const [id, name, vi] = l.slice(1).split('·').map(x => x.trim());
      secs.push({ id, name, vi: vi || '', words: [] }); lesson = null; last = null; return;
    }
    if (l[0] === '@') { lesson = l.slice(1).trim(); return; }
    if (l[0] === '>') { if (last) last.note = (last.note ? last.note + ' ' : '') + l.slice(1).trim(); else problems.push([i + 1, 'note with no entry']); return; }
    const m = ENTRY.exec(l), s = secs[secs.length - 1];
    if (!m || !s) { problems.push([i + 1, l]); return; }
    const w = { n: +m[1], term: m[2], pos: m[3], ipa: m[4], def: m[5], vi: m[6], unsure: !!m[7], lesson, sec: s.id,
      line: l.replace(/\s+\[\?\]$/, '') };
    w.key = 'word:' + s.id + ':' + w.n;
    if (w.n !== s.words.length + 1) problems.push([i + 1, 'number ' + w.n + ' should be ' + (s.words.length + 1)]);
    s.words.push(w); last = w;
  });
  return { secs, problems };
}
export function setWords(text) {
  const r = parseWords(text);
  SECTIONS = r.secs;
  SECTIONS.forEach(s => s.words.forEach(w => { BYKEY[w.key] = w; }));
  return r;
}
export const lessonWords = id => SECTIONS.flatMap(s => s.words.filter(w => w.lesson === id));

/* search ignores case and Vietnamese accents: "dong vi" finds "đồng vị"; terms that start with it first, then terms containing it, then Vietnamese and definitions */
export const fold = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export function searchWords(q, max) {
  q = fold(q).trim();
  if (!q) return [];
  const hits = [];
  SECTIONS.forEach(s => s.words.forEach(w => {
    const t = fold(w.term).indexOf(q);
    const rank = t === 0 ? 0 : t > 0 ? 1 : fold(w.vi).indexOf(q) > -1 ? 2 : fold(w.def).indexOf(q) > -1 ? 3 : -1;
    if (rank >= 0) hits.push([rank, w]);
  }));
  return hits.sort((a, b) => a[0] - b[0]).slice(0, max || 50).map(h => h[1]);
}
/* the word a label names (an element card's "Melting point" opens "melting point") */
export function wordFor(label) {
  const f = fold(label);
  for (const s of SECTIONS) for (const w of s.words) if (fold(w.term) === f) return w;
  return null;
}

/* ---------- practice: three kinds of choice question, the others from the same section ---------- */
const plainTerm = t => t.replace(/\s*\bsth\b/g, ' …').replace(/\s+…$/, ' …').trim();
export function wordQuestion(w, kind) {
  const sec = sectionOf(w.sec), pool = sec.words.filter(o => o !== w && o.term !== w.term);
  const others = shuffle(pool).slice(0, 3);
  kind = kind || pick(['vi', 'def', 'term']);
  const ch = (answer, list) => ({ kind: 'choice', answer, choices: shuffle([answer].concat(list.filter((x, i, a) => x !== answer && a.indexOf(x) === i))) });
  if (kind === 'vi') return Object.assign(ch(w.vi, others.map(o => o.vi)), { prompt: `What is “${plainTerm(w.term)}” in Vietnamese?`, say: w.term, srs: w.key, why: w.line });
  if (kind === 'def') return Object.assign(ch(w.term, others.map(o => o.term)), { prompt: `Which word means: ${w.def}?`, srs: w.key, why: w.line });
  return Object.assign(ch(w.term, others.map(o => o.term)), { prompt: `Which English word is “${w.vi}”?`, srs: w.key, why: w.line });
}
export function sectionQuestions(id, n) {
  const sec = sectionOf(id); if (!sec) return [];
  const ws = shuffle(sec.words).slice(0, Math.min(n || 12, sec.words.length));
  return ws.map((w, i) => wordQuestion(w, ['vi', 'def', 'term'][i % 3]));
}
