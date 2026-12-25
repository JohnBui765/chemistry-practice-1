/* Elements: start-up. Every module's init() runs in a fixed order (engine first, then the screens), then the app starts. */
import { S, Store, VERSION, init as initCore, loadState } from './engine/core.js';
import { BY, EL, loadElements, matchName, neighbours } from './engine/elements.js';
import { LESSONS, checkQuestions, lessonQuestions } from './engine/lessons.js';
import { srsUpdate } from './engine/srs.js';
import { atomState } from './ui/atom.js';
import { cardOpen, init as initCard, openCard } from './ui/card.js';
import { init as initLearn } from './ui/learn.js';
import { gameState, init as initPractice } from './ui/practice.js';
import { init as initProgress } from './ui/progress.js';
import { init as initRun, runState } from './ui/run.js';
import { init as initTable, render, setByUse, setOpener, tableByUse, zoomState } from './ui/table.js';
import { $, init as initUi, showTab } from './ui/ui.js';
import { init as initVoice } from './ui/voice.js';
import { buildBlankTable, buildLessonSheet } from './ui/worksheets.js';
import { SECTIONS, parseWords, searchWords, sectionQuestions } from './engine/words.js';
import { countWords, diagramSVG, init as initUses, openBody, openMeet, openUse, openUses } from './ui/uses.js';
import { BODY, MEET, SAY, USES, init as initWords, loadWords, openSayAloud, openSection, openWords, sectionText } from './ui/words.js';
import { closeViews, viewDepth } from './ui/ui.js';
import { init as initScenes, sceneNames, sceneSet, sceneState } from './ui/scenes.js';
import { init as initScenes6 } from './ui/scenes-r6.js';
import { init as initElemUses, elemUse, openInAction } from './ui/elemuses.js';

/* ---------- updates: a new version installs in the background and waits for Update (as in Drill) ---------- */
let updating = false;
function offerUpdate(reg) {
  if (!reg.waiting || !navigator.serviceWorker.controller) return;   /* the first install needs no prompt */
  $('#update').hidden = false;
  $('#updateBtn').onclick = () => {
    updating = true; $('#updateBtn').disabled = true; $('#updateMsg').textContent = 'Updating…';
    if (reg.waiting) reg.waiting.postMessage('skipWaiting');
  };
  $('#updateLater').onclick = () => { $('#update').hidden = true; };
}

initCore();
await Store.open();
loadState();
try { await loadElements(); }
catch (e) { document.body.insertAdjacentHTML('afterbegin', '<p class="body" style="color:var(--bad)">Elements could not load its element data. Open it once while online.</p>'); throw e; }
initUi();
initVoice();
initTable();
initCard();
initRun();
initLearn();
initPractice();
initProgress();
initWords();
initUses();
initScenes6();
initScenes();
initElemUses();
setOpener(openCard);
render();
showTab('table');
loadWords().catch(() => {});   /* the word lists and Uses pages load in the background; screens that need them wait for them */

/* test hooks (tests/run.mjs) */
window.__chem = {
  version: VERSION, state: () => S, saved: k => Store.saved(k), storeMode: () => Store.mode,
  el: z => BY(z), count: () => EL.length, matchName: s => { const e = matchName(s); return e ? e.z : null; }, neighbours: z => neighbours(BY(z)).map(e => e.z),
  lessons: () => LESSONS.map(l => l.id), lessonQs: id => lessonQuestions(id), checkQs: id => checkQuestions(id), srsUpdate,
  openCard: z => openCard(EL[z - 1]), byUse: on => setByUse(on), byUseOn: () => tableByUse(),
  atom: atomState, card: () => (cardOpen() ? cardOpen().z : null), run: runState, game: gameState, zoom: zoomState,
  sheet: (id, seed) => { const r = buildLessonSheet(id, seed); return { pages: r.pages, size: r.bytes.length, head: String.fromCharCode(...r.bytes.slice(0, 8)), questions: r.questions.length }; },
  words: () => loadWords().then(() => SECTIONS.map(s => [s.id, s.words.length])), search: q => searchWords(q).map(w => w.key), sectionText, sectionQs: (id, n) => sectionQuestions(id, n),
  parseWords, say: () => SAY, uses: () => USES, openWords, openSection, openSayAloud, openUses, openUse, openBody, openMeet, body: () => BODY, meet: () => MEET, countWords, diagram: (id, cols, lit) => diagramSVG((USES.pages.find(p => p.id === id) || BODY.pages.find(p => p.id === id) || MEET.pages.find(p => p.id === id)).diagram, cols, lit),
  closeViews, viewDepth, scenes: () => sceneNames(), elemUse: z => elemUse(z), openInAction: z => openInAction(z), sceneState: sel => sceneState(sel ? document.querySelector(sel) : null), sceneSet: (o, sel) => sceneSet(o, sel ? document.querySelector(sel) : null),
  blank: () => { const r = buildBlankTable({ first20: true }); return { size: r.bytes.length, head: String.fromCharCode(...r.bytes.slice(0, 8)) }; }
};

if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
  navigator.serviceWorker.register('./sw.js').then(reg => {
    offerUpdate(reg);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') offerUpdate(reg); });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}
