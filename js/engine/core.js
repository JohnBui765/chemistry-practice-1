/* Version, seeded random numbers, saved data and state. No DOM here. */
export const VERSION = 'elements-v4';   /* keep in step with VERSION in sw.js (the tests check) */
export const KEY = 'chem.';             /* every saved key starts with this */

/* ---------- randomness: one seedable source; ?seed=N replays a session ---------- */
function mulberry32(a) {
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export let rng = Math.random;   /* set in init() */
/* a worksheet's questions come from its own seed; the app's sequence carries on afterwards */
export function withSeed(seed, fn) { const keep = rng; rng = mulberry32(seed); try { return fn(); } finally { rng = keep; } }
export const rnd = (a, b) => a + Math.floor(rng() * (b - a + 1));
export const pick = arr => arr[Math.floor(rng() * arr.length)];
export function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- dates (the device's own day) ---------- */
export function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
export function addDays(day, n) { const [y, m, d] = day.split('-').map(Number), t = new Date(y, m - 1, d + n); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); }

/* ---------- storage ----------
   As in Drill: saved data lives in IndexedDB (database "chemistry-practice-1", store "kv"), and the app asks the
   browser to keep it (navigator.storage.persist). Each value is JSON text under its chem.* key. open() runs once at
   start-up and copies the database into memory, so get() and set() are instant. A database write finishes a moment
   after set() returns, so each change is also noted in localStorage under UNSAVED + key until the database has it,
   and open() saves any note left over. Without IndexedDB, localStorage is used; without both, memory only. */
export let Store;
function makeStore() {
  const DB = 'chemistry-practice-1', OS = 'kv', UNSAVED = 'chemistry-practice-1:unsaved:', GONE = '\u0000removed', NOTE_MAX = 200000;
  const mem = {};
  let mode = 'memory', db = null;
  const lsOk = (() => { try { localStorage.setItem('chemistry-practice-1:t', '1'); localStorage.removeItem('chemistry-practice-1:t'); return true; } catch (e) { return false; } })();
  const lsKeys = () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(KEY) === 0) out.push(k); } } catch (e) { /* none */ } return out; };
  const done = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const ended = t => new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error); });
  function connect() {
    return new Promise((res, rej) => {
      if (typeof indexedDB === 'undefined') { rej(new Error('no IndexedDB')); return; }
      const q = indexedDB.open(DB, 1);
      q.onupgradeneeded = () => q.result.createObjectStore(OS);
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
      q.onblocked = () => rej(new Error('blocked'));
      setTimeout(() => rej(new Error('IndexedDB did not answer')), 4000);
    });
  }
  function write(k, s) {
    let noted = false;
    if (lsOk && s.length <= NOTE_MAX) { try { localStorage.setItem(UNSAVED + k, s); noted = true; } catch (e) { /* full */ } }
    const t = db.transaction(OS, 'readwrite'), w = t.objectStore(OS);
    if (s === GONE) w.delete(k); else w.put(s, k);
    if (noted) t.oncomplete = () => { try { if (localStorage.getItem(UNSAVED + k) === s) localStorage.removeItem(UNSAVED + k); } catch (e) { /* saved next start */ } };
  }
  return {
    get live() { return mode !== 'memory'; },
    get mode() { return mode; },
    async open() {
      try {
        db = await connect();
        db.onversionchange = () => { db.close(); db = null; mode = 'closed'; };
        const st = db.transaction(OS, 'readonly').objectStore(OS);
        const [keys, vals] = await Promise.all([done(st.getAllKeys()), done(st.getAll())]);
        keys.forEach((k, i) => { mem[k] = vals[i]; });
        const notes = [];
        try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(UNSAVED) === 0) notes.push([k.slice(UNSAVED.length), localStorage.getItem(k)]); } } catch (e) { /* none */ }
        if (notes.length) {
          const t = db.transaction(OS, 'readwrite'), w = t.objectStore(OS);
          notes.forEach(([k, v]) => { if (v === GONE) { w.delete(k); delete mem[k]; } else { w.put(v, k); mem[k] = v; } });
          await ended(t);
          notes.forEach(([k]) => localStorage.removeItem(UNSAVED + k));
        }
        mode = 'idb';
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      } catch (e) {
        db = null;
        if (lsOk) { mode = 'local'; lsKeys().forEach(k => { mem[k] = localStorage.getItem(k); }); } else mode = 'memory';
      }
    },
    get(k, d) { try { const v = mem[k]; return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) {
      const s = JSON.stringify(v);
      mem[k] = s;
      if (mode === 'idb' && db) { try { write(k, s); return; } catch (e) { mode = lsOk ? 'local' : 'memory'; } }
      if (mode === 'local') try { localStorage.setItem(k, s); } catch (e) { /* kept in memory */ }
    },
    /* what is really saved under k, read back from the database (tests use it) */
    saved(k) {
      if (mode !== 'idb' || !db) return Promise.resolve(mode === 'local' ? localStorage.getItem(k) : null);
      return done(db.transaction(OS, 'readonly').objectStore(OS).get(k)).then(v => (v === undefined ? null : v));
    }
  };
}

/* ---------- state ----------
   cfg:     settings
   srs:     { itemKey: [box, 'YYYY-MM-DD' due] } for element facts and missed lesson questions
   lessons: { id: { best, runs, mastered: 'YYYY-MM-DD' } } and zone checks under 'check:' + zone id
   bests:   { mode + ':' + scope: best score }
   streak:  { last, n }
   drafts:  Write about it answers, by Uses page (added in elements-v2; an older backup simply has none) */
const DEFAULTS = { scope: 'all', speed: 'normal', voice: '' };
export let S = null;
const KEYS = ['cfg', 'srs', 'lessons', 'bests', 'streak', 'log', 'drafts'];
export function loadState() {
  S = {
    cfg: Object.assign({}, DEFAULTS, Store.get(KEY + 'cfg', {})),
    srs: Store.get(KEY + 'srs', {}),
    lessons: Store.get(KEY + 'lessons', {}),
    bests: Store.get(KEY + 'bests', {}),
    streak: Store.get(KEY + 'streak', { last: null, n: 0 }),
    log: Store.get(KEY + 'log', []),         /* the last 200 runs: [date, kind, id, score, of] */
    drafts: Store.get(KEY + 'drafts', {})    /* Write about it: { useId: { text, saved } } */
  };
}
export function save(...which) { (which.length ? which : KEYS).forEach(k => Store.set(KEY + k, S[k])); }
/* a backup: every saved key, as one object */
export function backup() { const o = { app: 'Elements', version: VERSION, saved: new Date().toISOString() }; KEYS.forEach(k => { o[k] = S[k]; }); return o; }
/* restore adds to what is there: lessons keep the better result, srs keeps the later due date */
export function restore(o) {
  if (!o || o.app !== 'Elements') throw new Error('This is not an Elements backup.');
  if (o.cfg) Object.assign(S.cfg, o.cfg);
  Object.entries(o.lessons || {}).forEach(([k, v]) => {
    const cur = S.lessons[k];
    if (!cur || (v.best || 0) > (cur.best || 0)) S.lessons[k] = Object.assign({}, cur || {}, v);
  });
  Object.entries(o.srs || {}).forEach(([k, v]) => { const cur = S.srs[k]; if (!cur || v[0] > cur[0]) S.srs[k] = v; });
  Object.entries(o.bests || {}).forEach(([k, v]) => { if (!(S.bests[k] >= v)) S.bests[k] = v; });
  if (o.streak && (!S.streak.last || (o.streak.last && o.streak.last > S.streak.last))) S.streak = o.streak;
  if (Array.isArray(o.log)) S.log = S.log.concat(o.log).slice(-200);
  Object.entries(o.drafts || {}).forEach(([k, v]) => { const cur = S.drafts[k]; if (!cur || (v.saved || '') > (cur.saved || '')) S.drafts[k] = v; });
  save();
}
export function bumpStreak() {
  const t = today();
  if (S.streak.last === t) return;
  S.streak.n = S.streak.last === addDays(t, -1) ? S.streak.n + 1 : 1;
  S.streak.last = t;
  save('streak');
}
export function logRun(kind, id, score, of) { S.log.push([today(), kind, id, score, of]); if (S.log.length > 200) S.log = S.log.slice(-200); bumpStreak(); save('log'); }

export function init() {
  const m = /[?&]seed=(\d+)/.exec(location.search);
  rng = mulberry32(m ? +m[1] : (Date.now() ^ Math.floor(performance.now() * 1000)) >>> 0);
  Store = makeStore();
}
