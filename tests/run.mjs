/* Browser checks with Puppeteer (headless Chrome).
   Once:  npm i puppeteer    (in any folder outside the app, or here; node_modules is not part of the app)
   Run:   python3 -m http.server 8000   then   node tests/run.mjs http://localhost:8000/
   The update check needs a second copy it can change: node tests/run.mjs URL COPY_URL COPY_FOLDER (see NOTES.md). */
import puppeteer from 'puppeteer';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = (process.argv[2] || 'http://localhost:8000/').replace(/\/?$/, '/');
const COPY = process.argv[3] ? process.argv[3].replace(/\/?$/, '/') : null, COPY_DIR = process.argv[4] || null;
const SHOTS = process.env.SHOTS || null;
const wait = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; } else { fail++; console.log('FAIL', m); } };

const SWTXT = readFileSync(process.env.APP_DIR ? join(process.env.APP_DIR, 'sw.js') : new URL('../sw.js', import.meta.url), 'utf8');
const V = /const VERSION = '([^']+)'/.exec(SWTXT)[1], CNAME = 'chemistry-practice-1-' + V;
const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
async function page(w, h, opts) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  p.errs = [];
  p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); });
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  const o = Object.assign({}, opts || {}), rm = o.reducedMotion; delete o.reducedMotion;
  await p.setViewport(Object.assign({ width: w, height: h, deviceScaleFactor: 2, isMobile: w < 700, hasTouch: w < 700 }, o));
  if (rm) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  p.ctx = ctx;
  return p;
}
async function boot(p, url) { await p.goto(url || BASE + '?seed=11', { waitUntil: 'networkidle0' }); await p.waitForFunction(() => window.__chem, { timeout: 10000 }); }
const H = (p, f, ...a) => p.evaluate(f, ...a);
async function tapAt(p, sel) {
  const r = await p.$eval(sel, el => { const b = el.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
  if (p.viewport().hasTouch) await p.touchscreen.tap(r[0], r[1]); else await p.mouse.click(r[0], r[1]);
  await wait(420);
}
/* tap a cell; if the table zooms in first, tap again */
async function tapCell(p, z) {
  const before = await H(p, () => __chem.zoom().k);
  await tapAt(p, `.cell[data-z="${z}"]`);
  const after = await H(p, () => __chem.zoom().k);
  if (after > before + .01) await tapAt(p, `.cell[data-z="${z}"]`);
}
async function answerRun(p, wrongAt) {
  for (let k = 0; k < 40; k++) {
    const st = await H(p, () => __chem.run());
    if (!st || st.done) return st;
    if (st.locked) { await wait(150); if (await p.$('#nextBtn')) await p.click('#nextBtn'); continue; }
    const q = st.q, wrong = wrongAt && wrongAt.includes(st.i);
    if (q.kind === 'scene') {
      await p.waitForSelector('#qPic .scene[data-on]');
      if (!wrong) await H(p, s => __chem.sceneSet(s, '#qPic .scene'), q.solve);
      await p.click('#sceneCheck');
    } else if (q.kind === 'num') {
      const v = String(wrong ? q.answer + 1 : q.answer);
      for (const d of v) await p.click(`#keypad [data-k="${d}"]`);
      await p.click('#keypad [data-k="ok"]');
    } else {
      const i = q.choices.findIndex(c => (wrong ? c !== q.answer : c === q.answer));
      await p.click(`#qAns .choice[data-i="${i}"]`);
    }
    await wait(wrong ? 200 : 800);
    if (wrong && await p.$('#nextBtn')) await p.click('#nextBtn');
  }
  return H(p, () => __chem.run());
}

/* ---------- 1. phone: boot, table, card, atom ---------- */
{
  const p = await page(375, 812);
  await boot(p);
  ok(await H(p, () => __chem.count()) === 118, 'boot: 118 elements');
  ok(await H(p, () => document.querySelectorAll('#grid .cell').length) === 118, 'table: 118 cells');
  ok(await H(p, () => __chem.storeMode()) === 'idb', 'storage: IndexedDB');
  const fitK = await H(p, () => __chem.zoom().fit);
  ok(fitK > .3 && fitK < 1, 'table fits a phone (' + fitK.toFixed(2) + ')');
  await tapAt(p, '.cell[data-z="11"]');
  ok(await H(p, () => __chem.card()) === null && await H(p, () => __chem.zoom().k) > fitK * 1.5, 'a small cell zooms in before it opens');
  await tapAt(p, '.cell[data-z="11"]');
  ok(await H(p, () => __chem.card()) === 11, 'second tap opens sodium');
  ok((await H(p, () => __chem.atom())).shells.join() === '2,8,1', 'sodium atom 2, 8, 1');
  ok(await H(p, () => document.querySelectorAll('#atom .e').length) === 11, 'sodium: 11 electrons drawn');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/1-card-na.png' });
  await p.click('#aLose');
  const na = await H(p, () => ({ a: __chem.atom(), cap: document.getElementById('aCap').textContent }));
  ok(na.a.shells.join() === '2,8' && /Na⁺/.test(na.cap) && /neon/.test(na.cap), 'Na⁺ is 2, 8 like neon');
  await p.click('#cClose'); await wait(400);
  ok(await H(p, () => __chem.card()) === null, 'card closes');
  /* iron: Build ends at the real configuration */
  await p.click('#zFit'); await wait(400);
  await tapCell(p, 26);
  ok(await H(p, () => __chem.card()) === 26, 'iron opens');
  ok(/2, 8, 8 rule stops/.test(await p.$eval('#cFacts', e => e.textContent)), 'iron says the 2, 8, 8 rule stops at calcium');
  await p.click('#aBuild');
  await p.waitForFunction(() => !__chem.atom().building, { timeout: 30000 });
  ok((await H(p, () => __chem.atom())).shells.join() === '2,8,14,2', 'Build ends at 2, 8, 14, 2');
  await p.click('#aSub'); await wait(150);
  ok(await H(p, () => document.querySelectorAll('#aSubs .sub').length) === 7, 'iron subshells: 7');
  await p.click('#aLose'); await p.click('#aLose');
  ok((await H(p, () => __chem.atom())).shells.join() === '2,8,14', 'Fe²⁺ loses its 4s electrons first');
  await p.click('#cClose'); await wait(400);
  /* families and First 20 */
  await p.click('#chips [data-fam="halogen"]');
  ok(await H(p, () => document.querySelectorAll('#grid .cell:not(.dim)').length) === 6, 'halogens chip leaves 6 cells lit');
  await p.click('#chips [data-fam=""]');
  await p.click('[data-span="20"]'); await wait(300);
  ok(await H(p, () => document.querySelectorAll('#grid .cell').length) === 20, 'First 20 shows 20 cells');
  await tapAt(p, '.cell[data-z="17"]');
  ok(await H(p, () => __chem.card()) === 17, 'First 20: one tap opens chlorine');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/2-card-cl-first20.png' });
  await p.click('#cClose'); await wait(400);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/3-first20.png' });
  await p.click('[data-span="all"]'); await wait(300);
  ok(p.errs.length === 0, 'no errors on the table: ' + p.errs.join(' | '));
  await p.ctx.close();
}

/* ---------- 2. lessons: a full run, learned, saved ---------- */
{
  const p = await page(375, 812);
  await boot(p);
  await p.click('.tab[data-tab="learn"]'); await wait(200);
  ok(await H(p, () => document.querySelectorAll('[data-lesson]').length) === 27, 'Learn lists 27 lessons');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/4-learn.png' });
  await p.click('[data-lesson="shells"]'); await wait(200);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/5-lesson.png' });
  await p.click('[data-go="shells"]'); await wait(200);
  ok(await H(p, () => __chem.run().n) === 20, 'a lesson has 20 questions');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/6-question.png' });
  const end = await answerRun(p, [4]);
  ok(end && end.done && end.res.filter(r => r.ok).length === 19, 'lesson: 19 of 20 right');
  const saved = JSON.parse(await H(p, () => __chem.saved('chem.lessons')) || '{}');
  ok(saved.shells && saved.shells.best === 19 && saved.shells.mastered, 'lesson learned and saved in IndexedDB');
  await p.click('#runBack'); await wait(200);
  ok(await H(p, () => !document.getElementById('lesson').hidden), 'back on the lesson page after Done');
  await p.click('#lesson [data-close="lesson"]'); await wait(200);
  await p.click('[data-check="atom"]'); await wait(200);
  ok(await H(p, () => __chem.run().n) === 12, 'zone check: 12 questions');
  const e2 = await answerRun(p);
  ok(e2 && e2.done && e2.res.every(r => r.ok), 'zone check answered');
  await p.click('#runBack'); await wait(200);
  ok(p.errs.length === 0, 'no errors in lessons: ' + p.errs.join(' | '));
  await p.ctx.close();
}

/* ---------- 3. games on the table, Daily review, Progress ---------- */
{
  const p = await page(390, 844);
  await boot(p);
  await p.click('.tab[data-tab="practice"]'); await wait(200);
  await p.click('[data-scope="first20"]');
  await p.click('[data-mode="find"]'); await wait(300);
  for (let i = 0; i < 10; i++) {
    const g = await H(p, () => __chem.game());
    if (g.over) break;
    const z = i === 2 ? (g.target === 1 ? 2 : 1) : g.target;   /* one wrong on purpose */
    await tapCell(p, z); await wait(i === 2 ? 1400 : 450);
  }
  const g = await H(p, () => __chem.game());
  ok(g.over && g.score === 9, 'Find it: 9 / 10 (' + g.score + ')');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/7-find-end.png' });
  await p.click('#gDone'); await wait(300);
  await p.click('[data-mode="name"]'); await wait(300);
  for (let i = 0; i < 10; i++) {
    const t = await H(p, () => __chem.game());
    if (t.over) break;
    const name = await H(p, z => __chem.el(z).n, t.target);
    await p.$eval('#nameIn', el => { el.value = ''; });
    await p.type('#nameIn', i === 0 ? name.toUpperCase() : name);
    await p.click('#nameForm button'); await wait(900);
  }
  ok((await H(p, () => __chem.game())).score === 10, 'Name it: 10 / 10');
  await p.click('#gDone'); await wait(300);
  await p.click('[data-mode="neigh"]'); await wait(300);
  for (let i = 0; i < 5; i++) {
    const t = await H(p, () => __chem.game());
    if (t.over) break;
    /* the cells to find are the lit cell's neighbours as drawn */
    const want = await H(p, z => {
      const c = document.querySelector(`.cell[data-z="${z}"]`), r = c.getBoundingClientRect(), out = [];
      document.querySelectorAll('#grid .cell').forEach(o => { const q = o.getBoundingClientRect(); const dx = Math.round((q.x - r.x) / r.width * 10) / 10, dy = Math.round((q.y - r.y) / r.height * 10) / 10; if ((Math.abs(dx) > .9 && Math.abs(dx) < 1.3 && Math.abs(dy) < .2) || (Math.abs(dy) > .9 && Math.abs(dy) < 1.3 && Math.abs(dx) < .2)) out.push(+o.dataset.z); });
      return out;
    }, t.target);
    for (const z of want) { await tapCell(p, z); }
    await wait(800);
  }
  ok((await H(p, () => __chem.game())).score === 5, 'Neighbours: 5 / 5 (' + (await H(p, () => __chem.game())).score + ')');
  await p.click('#gDone'); await wait(300);
  const dueN = await H(p, () => document.querySelector('#pReview .dot').textContent);
  ok(dueN === '1', 'Daily review: 1 due (the missed Find it)');
  await p.click('#pReview'); await wait(300);
  const r = await answerRun(p);
  ok(r && r.done && r.res.length === 1 && r.res[0].ok, 'review answered');
  await p.click('#runBack'); await wait(300);
  ok(await H(p, () => document.querySelector('#pReview .dot').textContent) === '✓', 'nothing due after the review');
  await p.click('.tab[data-tab="progress"]'); await wait(200);
  const known = await H(p, () => document.querySelector('.stat div:nth-child(2) b').textContent);
  ok(+known >= 10, 'Progress counts known elements (' + known + ')');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/8-progress.png' });
  ok(p.errs.length === 0, 'no errors in games: ' + p.errs.join(' | '));
  await p.ctx.close();
}

/* ---------- 4. worksheets ---------- */
{
  const p = await page(1280, 800);
  await boot(p);
  for (const id of await H(p, () => __chem.lessons())) {
    const s = await H(p, id => __chem.sheet(id, 4242), id);
    ok(s.head.startsWith('%PDF-1.4') && s.pages >= 2 && s.questions === 16, 'worksheet ' + id + ': ' + s.pages + ' pages');
  }
  const b = await H(p, () => __chem.blank());
  ok(b.head.startsWith('%PDF') && b.size > 5000, 'blank table PDF');
  if (SHOTS) { await p.screenshot({ path: SHOTS + '/9-laptop.png' }); }
  ok(p.errs.length === 0, 'no errors on a laptop: ' + p.errs.join(' | '));
  await p.ctx.close();
}

/* ---------- 5. narrow screen: 320 px, nothing wider than the screen ---------- */
{
  const p = await page(320, 568);
  await boot(p);
  for (const tab of ['table', 'learn', 'practice', 'progress']) {
    await p.click(`.tab[data-tab="${tab}"]`); await wait(200);
    const wide = await H(p, () => Array.from(document.querySelectorAll('.view.on *')).filter(e => !e.closest('#grid') && !e.closest('.chips') && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName).slice(0, 3));
    ok(!wide.length, '320 px ' + tab + ': nothing too wide ' + wide.join(','));
  }
  await p.click('.tab[data-tab="learn"]'); await p.click('[data-lesson="ions"]'); await p.click('[data-go="ions"]'); await wait(200);
  const keys = await H(p, () => Array.from(document.querySelectorAll('#qAns .choice, #keypad button')).filter(b => b.offsetParent).map(b => b.getBoundingClientRect().height));
  ok(keys.length && keys.every(h => h >= 44), '320 px: buttons at least 44 px tall');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/10-320.png' });
  ok(p.errs.length === 0, 'no errors at 320 px: ' + p.errs.join(' | '));
  await p.ctx.close();
}

/* ---------- 6b. words, Saying aloud, Uses, the card's Uses button, the Find it pan fix (elements-v2) ---------- */
{
  const p = await page(375, 812);
  await boot(p);
  const secs = await H(p, () => __chem.words());
  ok(secs.length === 31 && secs.reduce((a, s) => a + s[1], 0) === 580, 'words load: 31 sections, 580 entries');
  ok((await H(p, () => __chem.search('dong vi'))).includes('word:atom:' + (await H(p, () => __chem.search('isotope')))[0].split(':')[2]), 'search "dong vi" finds isotope');
  await p.click('.tab[data-tab="learn"]'); await wait(200);
  await p.click('[data-open="words"]'); await wait(300);
  ok(await H(p, () => !document.getElementById('pg').hidden && document.querySelectorAll('#pgBody [data-sec]').length === 31), 'Words lists 31 sections');
  await p.type('#wq', 'dong vi'); await wait(200);
  ok(/isotope \(n\)/.test(await p.$eval('#whits', e => e.textContent)), 'typing "dong vi" shows isotope');
  await p.$eval('#wq', e => { e.value = ''; e.dispatchEvent(new Event('input')); });
  await p.click('[data-sec="atom"]'); await wait(300);
  const first = await p.$eval('#pgBody .wl', e => e.textContent);
  ok(/^1\. atom \(n\) \/ˈætəm\/: .+ \| nguyên tử$/.test(first), 'section line in the owner format: ' + first);
  ok(await H(p, () => document.querySelectorAll('#pgBody .wn').length) > 0, 'notes on a small line');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/11-words-section.png' });
  const txt = await H(p, () => __chem.sectionText('atom'));
  ok(txt.split('\n').length === 29 && txt.split('\n')[1] === first, 'Copy the list gives the lines as written');
  await p.click('[data-practise="atom"]'); await wait(300);
  ok(await H(p, () => __chem.run().n) === 12, 'word practice: 12 questions');
  const wr = await answerRun(p, [0, 1]);
  ok(wr && wr.done && wr.res.filter(r => r.ok).length === 10, 'word practice answered (2 wrong)');
  const srs = JSON.parse(await H(p, () => __chem.saved('chem.srs')) || '{}');
  ok(Object.keys(srs).filter(k => k.startsWith('word:atom:')).length === 12, 'word practice saved on the boxes');
  await p.click('#runBack'); await wait(300);
  ok(await H(p, () => !document.getElementById('pg').hidden), 'back on the section after practice');
  await H(p, () => __chem.closeViews());
  await p.click('.tab[data-tab="practice"]'); await wait(300);
  ok(await H(p, () => document.querySelector('#pReview .dot').textContent) === '2', 'Daily review counts the 2 missed words');
  await p.click('#pReview'); await wait(300);
  ok((await H(p, () => __chem.run())).q.srs.startsWith('word:'), 'review asks a word');
  await answerRun(p); await p.click('#runBack'); await wait(300);
  /* Saying aloud */
  await p.click('.tab[data-tab="learn"]'); await wait(200);
  await p.click('[data-open="say"]'); await wait(300);
  ok(await H(p, () => document.querySelectorAll('#pgBody .sayshow').length >= 40 && document.querySelectorAll('#pgBody .fixes .no').length > 0), 'Saying aloud: items and ✗/✓ fixes');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/12-say.png' });
  await p.click('#pgBack'); await wait(200);
  ok(await H(p, () => document.getElementById('pg').hidden), 'Back closes the page');
  /* Uses */
  await p.click('[data-open="uses"]'); await wait(300);
  ok(await H(p, () => document.querySelectorAll('#pgBody [data-use]').length) === 6, 'Uses: 6 pages');
  await p.click('[data-use="aluminium"]'); await wait(300);
  ok(await H(p, () => document.querySelectorAll('#pgBody .diagram .dstage').length) === 8, 'aluminium diagram: 8 stages');
  await p.click('#dNext'); await p.click('#dNext'); await wait(200);
  const cap = await p.$eval('#dcap', e => e.innerHTML);
  ok(/Stage 2 of 8/.test(cap) && /mark class="pv"/.test(cap) && await H(p, () => document.querySelectorAll('#pgBody .dstage.dim').length === 7), 'Next step lights stage 2 with its passive marked');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/13-uses-diagram.png' });
  await p.click('#dAll'); await wait(150);
  ok(await H(p, () => document.querySelectorAll('#pgBody .dstage.dim').length === 0), 'Show all');
  const wide = await H(p, () => Array.from(document.querySelectorAll('#pgBody *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).length);
  ok(!wide, 'Uses page fits 375 px');
  await p.click('[data-write="aluminium"]'); await wait(300);
  await p.type('#wText', 'The diagram shows how bauxite is turned into drinks cans. First, the ore is mined.');
  await wait(700);
  ok(/^1[56] words$/.test(await p.$eval('#wCount', e => e.textContent)), 'word count: ' + await p.$eval('#wCount', e => e.textContent));
  ok(/bauxite/.test((JSON.parse(await H(p, () => __chem.saved('chem.drafts')) || '{}').aluminium || {}).text || ''), 'draft saved');
  await p.click('#wModel'); await wait(150);
  ok(await H(p, () => document.querySelectorAll('#wModelBox mark.sq').length >= 5 && document.querySelectorAll('#wModelBox mark.pv').length >= 5), 'model answer marks sequencers and passives');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/14-write.png' });
  await H(p, () => __chem.closeViews());
  /* fertiliser: the recycling arrow goes back to the reactor */
  ok(/class="darr back"/.test(await H(p, () => __chem.diagram('fertiliser', 2, null))), 'Haber diagram has the loop back');
  /* the card */
  await p.click('.tab[data-tab="table"]'); await wait(200);
  await tapCell(p, 13);
  ok(await H(p, () => !!document.querySelector('#cFacts [data-usepage="aluminium"]')), 'aluminium card has Where you meet it');
  ok(await H(p, () => !!document.querySelector('#cFacts [data-word]')), 'card labels link to words');
  await p.click('#cFacts [data-usepage]'); await wait(400);
  ok(await H(p, () => __chem.card() === null && /bauxite/i.test(document.getElementById('pgBody').textContent)), 'Where you meet it opens the aluminium page');
  await H(p, () => __chem.closeViews());
  /* a lesson page shows its words */
  await p.click('.tab[data-tab="learn"]'); await wait(200);
  await p.click('[data-lesson="isotopes"]'); await wait(300);
  ok(/Words in this lesson/.test(await p.$eval('#lessonBody', e => e.textContent)) && /isotope \(n\)/.test(await p.$eval('#lessonBody', e => e.textContent)), 'lesson page: Words in this lesson');
  await p.click('#lesson [data-close="lesson"]'); await wait(200);
  /* Find it: a wrong tap keeps a visible cell where it is (hydrogen stays on screen) */
  await p.click('.tab[data-tab="practice"]'); await wait(200);
  await p.click('[data-scope="all"]'); await p.click('[data-mode="find"]'); await wait(400);
  const g0 = await H(p, () => __chem.game());
  const wrongZ = g0.target === 1 ? 2 : 1;
  await tapCell(p, wrongZ); await wait(300);
  const hpos = await H(p, () => { const r = document.querySelector('.cell[data-z="1"]').getBoundingClientRect(); return [r.left, r.right]; });
  const tpos = await H(p, z => { const r = document.querySelector(`.cell[data-z="${z}"]`).getBoundingClientRect(); return [r.left, r.right]; }, g0.target);
  ok(!(hpos[0] < -1 && hpos[1] > 1), 'Find it pan: hydrogen is not cut by the edge (' + hpos.map(Math.round).join(' to ') + ')');
  ok(tpos[0] >= -1 && tpos[1] <= 376, 'Find it pan: the lit cell is on screen');
  await p.click('#slipStop'); await wait(200);
  ok(p.errs.length === 0, 'no errors in words and uses: ' + p.errs.join(' | '));
  await p.ctx.close();
}
/* ---------- 6c. laptop: the diagram in four columns; 320 px: the Uses page fits ---------- */
{
  const p = await page(1280, 800);
  await boot(p);
  await H(p, () => __chem.words());
  await H(p, () => __chem.openUse('water')); await wait(300);
  const vb = await p.$eval('#pgBody .diagram', e => e.getAttribute('viewBox').split(' ').map(Number));
  ok(vb[2] > vb[3], 'laptop: the diagram is wider than tall (four columns)');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/15-uses-laptop.png' });
  ok(p.errs.length === 0, 'no errors on a laptop page: ' + p.errs.join(' | '));
  await p.ctx.close();
  const q = await page(320, 568);
  await boot(q);
  await H(q, () => __chem.words());
  for (const id of ['water', 'aluminium', 'salt', 'iron', 'cement', 'fertiliser']) {
    await H(q, id => { __chem.closeViews(); __chem.openUse(id); }, id); await wait(250);
    const wide = await H(q, () => Array.from(document.querySelectorAll('#pgBody *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className.baseVal || e.className || e.tagName).slice(0, 3));
    ok(!wide.length, '320 px ' + id + ' page fits ' + wide.join(','));
  }
  await H(q, () => { __chem.closeViews(); __chem.openWords(); }); await wait(250);
  await q.click('[data-sec="shells"]'); await wait(250);
  const wide2 = await H(q, () => Array.from(document.querySelectorAll('#pgBody *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).length);
  ok(!wide2, '320 px words section fits');
  ok(q.errs.length === 0, 'no errors at 320 px pages: ' + q.errs.join(' | '));
  await q.ctx.close();
}

/* ---------- 6d. zones 4–6 and In the body (elements-v3) ---------- */
{
  const p = await page(375, 812);
  await boot(p);
  await p.click('.tab[data-tab="learn"]'); await wait(200);
  for (const [id, sel] of [['boxes', '.pic .boxes'], ['order', '.pic svg.ordersvg'], ['lattice', '.pic .scene svg.scsvg'], ['molecules', '.pic svg.dcsvg'], ['formulae', '.pic svg.trsvg']]) {
    await p.evaluate(id => document.querySelector(`[data-lesson="${id}"]`).click(), id); await wait(250);
    ok(await H(p, sel => !!document.querySelector('#lessonBody ' + sel), sel), id + ' lesson shows its picture');
    const wide = await H(p, () => Array.from(document.querySelectorAll('#lessonBody *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).length);
    ok(!wide, id + ' lesson fits 375 px');
    await p.click('#lesson [data-close="lesson"]'); await wait(150);
  }
  for (const id of ['boxes', 'formulae', 'molecules']) {
    await p.evaluate(id => document.querySelector(`[data-lesson="${id}"]`).click(), id); await wait(250);
    await p.click(`[data-go="${id}"]`); await wait(250);
    const end = await answerRun(p, [6]);
    ok(end && end.done && end.res.filter(r => r.ok).length === 19, id + ': 19 of 20 and learned');
    await p.click('#runBack'); await wait(250);
    await p.click('#lesson [data-close="lesson"]'); await wait(150);
  }
  const saved = JSON.parse(await H(p, () => __chem.saved('chem.lessons')) || '{}');
  ok(saved.boxes && saved.boxes.mastered && saved.formulae && saved.molecules, 'new lessons saved as learned');
  await p.click('[data-open="body"]'); await wait(300);
  ok(await H(p, () => document.querySelectorAll('#pgBody [data-use]').length) === 6, 'In the body: 6 pages');
  await p.click('[data-use="ironbody"]'); await wait(300);
  ok(/not medical advice/i.test(await p.$eval('#pgBody .body-note', e => e.textContent)), 'iron page says it is not medical advice');
  ok(await H(p, () => document.querySelectorAll('#pgBody .diagram .dstage').length === 8 && /class="darr back"/.test(document.querySelector('#pgBody .diagram').outerHTML)), 'iron diagram: 8 stages and the recycling loop');
  await p.click('#dNext'); await wait(200);
  ok(/Stage 1 of 8/.test(await p.$eval('#dcap', e => e.textContent)), 'iron Next step');
  if (SHOTS) { await p.$eval('#dwrap', e => e.scrollIntoView()); await wait(200); await p.screenshot({ path: SHOTS + '/16-iron-body.png' }); }
  const wideB = await H(p, () => Array.from(document.querySelectorAll('#pgBody *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).length);
  ok(!wideB, 'iron page fits 375 px');
  await H(p, () => { __chem.closeViews(); __chem.openUse('zincbody'); }); await wait(300);
  ok(/HCO₃⁻/.test(await p.$eval('#pgBody', e => e.textContent)), 'zinc page shows the carbonic anhydrase equation');
  await H(p, () => __chem.closeViews());
  await p.click('.tab[data-tab="table"]'); await wait(200);
  await tapCell(p, 26);
  ok(await H(p, () => !!document.querySelector('#cFacts [data-usepage="ironbody"]') && !!document.querySelector('#cFacts [data-usepage="iron"]')), 'iron card: steel and In your body');
  await p.click('#cFacts [data-usepage="ironbody"]'); await wait(400);
  ok(await H(p, () => /haemoglobin/i.test(document.getElementById('pgBody').textContent)), 'In your body opens the iron page');
  await H(p, () => __chem.closeViews());
  ok(p.errs.length === 0, 'no errors in zones 4–6 and In the body: ' + p.errs.join(' | '));
  await p.ctx.close();
  const q = await page(320, 568);
  await boot(q);
  await q.click('.tab[data-tab="learn"]'); await wait(200);
  for (const id of ['sublevels', 'order', 'boxes', 'ioncharge', 'formulae', 'lattice', 'sharing', 'molecules', 'structures']) {
    await q.evaluate(id => document.querySelector(`[data-lesson="${id}"]`).click(), id); await wait(200);
    const wide = await H(q, () => Array.from(document.querySelectorAll('#lessonBody *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className.baseVal || e.className || e.tagName).slice(0, 3));
    ok(!wide.length, '320 px ' + id + ' lesson fits ' + wide.join(','));
    await q.click('#lesson [data-close="lesson"]'); await wait(120);
  }
  ok(q.errs.length === 0, 'no errors at 320 px lessons: ' + q.errs.join(' | '));
  await q.ctx.close();
}

/* ---------- 6e. zones 7–8 and Where they meet (elements-v4) ---------- */
{
  const p = await page(375, 812);
  await boot(p);
  await p.click('.tab[data-tab="learn"]'); await wait(200);
  for (const [id, sel] of [['counting', '.pic .fpic'], ['balancing', '.pic .sides'], ['mr', '.pic .fsum'], ['amount', '.pic svg.trisvg'], ['reacting', '.pic .steps'], ['gases', '.pic .molar']]) {
    await p.evaluate(id => document.querySelector(`[data-lesson="${id}"]`).click(), id); await wait(250);
    ok(await H(p, sel => !!document.querySelector('#lessonBody ' + sel), sel), id + ' lesson shows its picture');
    await p.click('#lesson [data-close="lesson"]'); await wait(150);
  }
  for (const id of ['balancing', 'amount', 'gases']) {
    await p.evaluate(id => document.querySelector(`[data-lesson="${id}"]`).click(), id); await wait(250);
    await p.click(`[data-go="${id}"]`); await wait(250);
    const end = await answerRun(p, [5]);
    ok(end && end.done && end.res.filter(r => r.ok).length === 19, id + ': 19 of 20');
    await p.click('#runBack'); await wait(250);
    await p.click('#lesson [data-close="lesson"]'); await wait(150);
  }
  /* the decimal keypad: 12.395 typed for 0.5 mol at 24.79 L, and 12.4 accepted as its rounding */
  await p.evaluate(() => document.querySelector('[data-lesson="gases"]').click()); await wait(200);
  await p.click('[data-go="gases"]'); await wait(250);
  let seen = false;
  for (let k = 0; k < 20 && !seen; k++) {
    const st = await H(p, () => __chem.run());
    if (st.q.kind === 'num' && st.q.dec) {
      seen = true;
      ok(await H(p, () => !!document.querySelector('#keypad [data-k="."]')), 'the keypad shows a decimal point for a mole question');
      const v = String(Math.round(st.q.answer * 10) / 10);
      for (const d of v) await p.click(`#keypad [data-k="${d}"]`);
      await p.click('#keypad [data-k="ok"]'); await wait(300);
      const r = await H(p, () => __chem.run());
      ok(r.res[r.res.length - 1].ok === (Math.abs(+v - st.q.answer) <= st.q.tol + 1e-9), 'rounding to one decimal place is judged by the tolerance (' + v + ' for ' + st.q.answer + ')');
    } else if (st.done) break;
    else {
      if (st.q.kind === 'num') { for (const d of String(st.q.answer)) await p.click(`#keypad [data-k="${d}"]`); await p.click('#keypad [data-k="ok"]'); }
      else await p.click(`#qAns .choice[data-i="${st.q.choices.indexOf(st.q.answer)}"]`);
      await wait(900);
    }
  }
  ok(seen, 'a gas question with a decimal answer came up');
  await p.click('#runQuit'); await wait(200);
  await p.click('#lesson [data-close="lesson"]'); await wait(150);
  /* Where they meet */
  await p.click('[data-open="meet"]'); await wait(300);
  ok(await H(p, () => document.querySelectorAll('#pgBody [data-use]').length) === 4, 'Where they meet: 4 pages');
  await p.click('[data-use="photo"]'); await wait(300);
  ok(await H(p, () => document.querySelectorAll('#pgBody .diagram .sv').length > 0 && document.querySelectorAll('#pgBody .diagram .sh').length > 0 && !!document.querySelector('#pgBody .sidekey')), 'photosynthesis diagram tags vô cơ and hữu cơ');
  ok(await H(p, () => document.querySelectorAll('#pgBody .eqlist .eqn').length) === 2, 'photosynthesis and respiration equations');
  if (SHOTS) { await p.$eval('#dwrap', e => e.scrollIntoView()); await wait(200); await p.screenshot({ path: SHOTS + '/17-meet-photo.png' }); }
  for (const id of ['nitrogen', 'soap', 'cooker']) {
    await H(p, id => { __chem.closeViews(); __chem.openUse(id); }, id); await wait(300);
    const wide = await H(p, () => Array.from(document.querySelectorAll('#pgBody *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).length);
    ok(!wide && await H(p, () => document.querySelectorAll('#pgBody .diagram .dstage').length >= 6), id + ' page fits and has its diagram');
  }
  await H(p, () => __chem.closeViews());
  await p.click('.tab[data-tab="table"]'); await wait(200);
  await tapCell(p, 12);
  ok(await H(p, () => !!document.querySelector('#cFacts [data-usepage="photo"]')), 'magnesium card: Where they meet');
  await p.click('#cClose'); await wait(400);
  ok(p.errs.length === 0, 'no errors in zones 7–8 and Where they meet: ' + p.errs.join(' | '));
  await p.ctx.close();
  const q = await page(320, 568);
  await boot(q);
  await q.click('.tab[data-tab="learn"]'); await wait(200);
  for (const id of ['counting', 'balancing', 'mr', 'amount', 'reacting', 'gases']) {
    await q.evaluate(id => document.querySelector(`[data-lesson="${id}"]`).click(), id); await wait(200);
    const wide = await H(q, () => Array.from(document.querySelectorAll('#lessonBody *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className.baseVal || e.className || e.tagName).slice(0, 3));
    ok(!wide.length, '320 px ' + id + ' lesson fits ' + wide.join(','));
    await q.click('#lesson [data-close="lesson"]'); await wait(120);
  }
  await q.evaluate(() => document.querySelector('[data-lesson="amount"]').click()); await wait(200);
  await q.click('[data-go="amount"]'); await wait(250);
  for (let k = 0; k < 6; k++) { const st = await H(q, () => __chem.run()); if (st.q.kind === 'num' && st.q.dec) break; await answerRun(q, []); break; }
  const keys = await H(q, () => Array.from(document.querySelectorAll('#keypad button')).filter(b => b.offsetParent).map(b => b.getBoundingClientRect()));
  ok(!keys.length || keys.every(r => r.height >= 44 && r.bottom <= innerHeight + 1), '320 px: decimal keypad keys are 44 px and on screen');
  ok(q.errs.length === 0, 'no errors at 320 px zones 7–8: ' + q.errs.join(' | '));
  await q.ctx.close();
}

/* ---------- 6f. the body in action (elements-v5): live scenes, zone 9, moving arrows ---------- */
{
  const p = await page(375, 812);
  await boot(p);
  ok((await H(p, () => __chem.scenes())).length === 14, 'fourteen scenes');
  /* each body page has its scene; drive it to a state and read it back */
  const drive = { ironbody: [{ p: 100, co: 0 }, s => s.o2 === 4], zincbody: [{ enzyme: true, converted: 2 }, s => s.converted === 2], nakb: [{ pumps: 2, fire: 1 }, s => s.naOut === 6 && s.kIn === 4 && s.fired === 1],
    calcium: [{ t: 0.55 }, s => s.contracted === true], iodine: [{ sites: [1, 1, 1, 0] }, s => s.name === 'T3' && s.count === 3], fluoride: [{ fluoride: true, attacks: 2 }, s => s.fluoride && s.attacks === 2] };
  for (const [id, [set, test]] of Object.entries(drive)) {
    await H(p, id => { __chem.closeViews(); __chem.openUse(id); }, id); await wait(400);
    ok(await H(p, () => !!document.querySelector('#pgBody .scene[data-on] svg')), id + ': In action scene drawn');
    const st = await H(p, s => __chem.sceneSet(s, '#pgBody .scene'), set);
    ok(st && test(st), id + ' scene state ' + JSON.stringify(st));
    if (SHOTS) { await p.$eval('#pgBody .scene', e => e.scrollIntoView({ block: 'center' })); await wait(300); await p.screenshot({ path: SHOTS + '/r5-' + id + '.png' }); }
  }
  /* carbon monoxide: with 1 site taken, lung oxygen fills only 3 */
  await H(p, () => { __chem.closeViews(); __chem.openUse('ironbody'); }); await wait(300);
  ok((await H(p, () => __chem.sceneSet({ p: 100, co: 1 }, '#pgBody .scene'))).o2 === 3, 'CO on one site: 3 carry oxygen');
  await p.click('#pgBody .sc-co\\+'); await wait(100);
  ok((await H(p, () => __chem.sceneState('#pgBody .scene'))).co === 2, 'the CO button adds a site');
  /* the nerve: Fire plays the signal; the pump button counts 3 out and 2 in */
  await H(p, () => { __chem.closeViews(); __chem.openUse('nakb'); }); await wait(300);
  await p.click('#pgBody .sc-pump'); await p.click('#pgBody .sc-fire'); await wait(4000);
  const nv = await H(p, () => __chem.sceneState('#pgBody .scene'));
  ok(nv.naOut === 3 && nv.kIn === 2 && nv.fired === 1 && nv.t === 1, 'nerve: pump 3 out 2 in, signal played to the end ' + JSON.stringify(nv));
  /* the shelf: body by element, mass then atoms */
  await H(p, () => __chem.closeViews()); await p.click('.tab[data-tab="learn"]'); await wait(200);
  await p.click('[data-open="body"]'); await wait(300);
  ok((await H(p, () => __chem.sceneState('#pgBody .scene'))).top === 'O', 'by mass, oxygen first');
  await p.click('#pgBody [data-m="atoms"]'); await wait(100);
  ok((await H(p, () => __chem.sceneState('#pgBody .scene'))).top === 'H', 'by atoms, hydrogen first');
  if (SHOTS) { await p.$eval('#pgBody .scene', e => e.scrollIntoView({ block: 'center' })); await wait(200); await p.screenshot({ path: SHOTS + '/r5-bodyels.png' }); }
  /* moving arrows on a process page */
  await H(p, () => { __chem.closeViews(); __chem.openUse('water'); }); await wait(300);
  await p.click('#dwrap [data-st="1"]').catch(() => {}); await wait(200);
  ok(await H(p, () => document.querySelectorAll('#dwrap .dtok').length) === 3, 'process page: tokens move along the lit arrow');
  await H(p, () => __chem.closeViews());
  /* zone 5: electron transfer and the lattice in three states */
  await p.click('.tab[data-tab="learn"]'); await wait(200);
  await p.evaluate(() => document.querySelector('[data-lesson="ioncharge"]').click()); await wait(300);
  await p.click('#lessonBody .sc-step'); await p.click('#lessonBody .sc-step'); await wait(100);
  const tr = await H(p, () => __chem.sceneState('#lessonBody .scene'));
  ok(tr.charge === 2, 'transfer: Mg gives 2 electrons by step 2 ' + JSON.stringify(tr));
  if (SHOTS) { await p.$eval('#lessonBody .scene', e => e.scrollIntoView({ block: 'center' })); await wait(200); await p.screenshot({ path: SHOTS + '/r5-transfer.png' }); }
  await p.click('#lesson [data-close="lesson"]'); await wait(150);
  await p.evaluate(() => document.querySelector('[data-lesson="lattice"]').click()); await wait(300);
  ok((await H(p, () => __chem.sceneState('#lessonBody .scene'))).conducts === false, 'solid salt: bulb off');
  await p.click('#lessonBody [data-state="molten"]'); await wait(100);
  ok((await H(p, () => __chem.sceneState('#lessonBody .scene'))).conducts === true, 'molten salt: bulb on');
  if (SHOTS) { await p.$eval('#lessonBody .scene', e => e.scrollIntoView({ block: 'center' })); await wait(300); await p.screenshot({ path: SHOTS + '/r5-lattice.png' }); }
  await p.click('#lesson [data-close="lesson"]'); await wait(150);
  /* zone 9: each lesson run passes with hands-on questions in stage 1 */
  for (const id of ['signals', 'proteins', 'bones']) {
    await p.evaluate(id => document.querySelector(`[data-lesson="${id}"]`).click(), id); await wait(300);
    ok(await H(p, () => !!document.querySelector('#lessonBody .scene')), id + ' lesson shows a live scene');
    await p.click(`[data-go="${id}"]`); await wait(300);
    if (SHOTS && id === 'proteins') { await p.waitForSelector('#qPic .scene[data-on]'); await wait(200); await p.screenshot({ path: SHOTS + '/r5-question.png' }); }
    const end = await answerRun(p, [1]);
    ok(end && end.done && end.res.filter(r => r.ok).length === 19, id + ': 19 of 20, a wrong hands-on answer counted');
    await p.click('#runBack'); await wait(250);
    await p.click('#lesson [data-close="lesson"]'); await wait(150);
  }
  ok(p.errs.length === 0, 'no errors in the body scenes: ' + p.errs.join(' | '));
  await p.ctx.close();
  /* 320 px and Reduce Motion: scenes fit, Play jumps a step, tokens stand still */
  const q = await page(320, 640, { reducedMotion: true });
  await boot(q);
  for (const id of ['ironbody', 'nakb', 'calcium', 'iodine', 'fluoride', 'zincbody']) {
    await H(q, id => { __chem.closeViews(); __chem.openUse(id); }, id); await wait(300);
    const wide = await H(q, () => Array.from(document.querySelectorAll('#pgBody .scene *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className.baseVal || e.className || e.tagName).slice(0, 3));
    ok(!wide.length, '320 px ' + id + ' scene fits ' + wide.join(','));
    const small = await H(q, () => Array.from(document.querySelectorAll('#pgBody .scene button')).filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length);
    ok(small === 0, '320 px ' + id + ' scene buttons are 44 px');
  }
  await H(q, () => { __chem.closeViews(); __chem.openUse('calcium'); }); await wait(300);
  await q.click('#pgBody .sc-play'); await wait(150);
  ok((await H(q, () => __chem.sceneState('#pgBody .scene'))).t === 0.2, 'Reduce Motion: Play goes one step');
  await H(q, () => { __chem.closeViews(); __chem.openUse('water'); }); await wait(300);
  await q.click('#dwrap [data-st="1"]').catch(() => {}); await wait(200);
  ok(await H(q, () => document.querySelectorAll('#dwrap .dtok').length === 3 && !document.querySelector('#dwrap animateMotion')), 'Reduce Motion: tokens stand still');
  ok(q.errs.length === 0, 'no errors at 320 px scenes: ' + q.errs.join(' | '));
  await q.ctx.close();
}

/* ---------- 6g. every element at work (elements-v6): the use panel on every card, five live templates, the table by use ---------- */
{
  const p = await page(375, 812);
  await boot(p);
  await H(p, () => __chem.words()); await wait(300);
  /* every card has the panel with sources */
  const bad = await H(p, () => { const out = []; for (let z = 1; z <= 118; z++) { __chem.openCard(z); const q = document.querySelector('#cFacts .upanel'); if (!q || !q.querySelector('.usrc a') || !q.querySelector('.ubig').textContent.trim()) out.push(z); } return out; });
  ok(bad.length === 0, 'all 118 cards show the Most common use panel with sources ' + bad.join(','));
  const card = z => H(p, z => { __chem.openCard(z); const q = document.querySelector('#cFacts .upanel'); return { big: q.querySelector('.ubig').textContent, lab: q.querySelector('.ulab').textContent, share: !!q.querySelector('.ushare'), one: /One source/.test(q.textContent), dis: /Sources disagree/.test(q.textContent), un: /Not ranked/.test(q.textContent), act: !!q.querySelector('[data-action]'), txt: q.textContent }; }, z);
  const ar = await card(18); ok(/shielding gas for welding/.test(ar.big), 'argon leads with welding');
  const co = await card(27); ok(/battery/i.test(co.big) && /Also: .*blue/.test(co.txt), 'cobalt leads with batteries, keeps the old line as Also');
  const fe = await card(26); ok(/steel/i.test(fe.big) && fe.share && fe.act, 'iron: steel, share bar, In action');
  ok(await H(p, () => !!document.querySelector('#cFacts [data-usepage="ironbody"]')), 'iron card still links In your body');
  const ne = await card(10); ok(/chips/.test(ne.big) && ne.dis, 'neon: chip lasers, sources disagree');
  const y = await card(39); ok(y.un && /not rank/.test(y.big), 'yttrium not ranked');
  const rn = await card(86); ok(rn.lab === 'A hazard, not a use' && /Why it matters/.test(rn.txt), 'radon: a hazard, not a use');
  const og = await card(118); ok(/^None outside research/.test(og.big) && /half-life of about 0.7 milliseconds/.test(og.txt) && og.act, 'oganesson: research only, half-life, a scene');
  const be = await card(4); ok(be.one, 'beryllium marked one source');
  const nd = await card(60); ok(nd.share && !nd.act && /2008/.test(nd.txt), 'neodymium: 2008 share, scene to come');
  if (SHOTS) { await H(p, () => { __chem.openCard(26); document.querySelector('#cFacts .upanel').scrollIntoView(); }); await wait(300); await p.screenshot({ path: SHOTS + '/r6-card-iron.png' }); }
  if (SHOTS) { await H(p, () => { __chem.openCard(10); document.querySelector('#cFacts .upanel').scrollIntoView(); }); await wait(300); await p.screenshot({ path: SHOTS + '/r6-card-neon.png' }); }
  await H(p, () => document.getElementById('cClose').click()); await wait(200);
  /* the five live templates, each driven to a state */
  const drive = [
    [7, 'flow', { lit: 2 }, s => s.lit === 2 && s.stages >= 3],
    [26, 'alloy', { pct: 1, push: 1 }, s => s.foreign >= 1 && s.pinned],
    [26, 'alloy', { pct: 0, push: 1 }, s => s.slid],
    [82, 'battery', { mode: 'use', t: 0.5 }, s => s.lit && s.level === 0.5],
    [3, 'battery', { mode: 'charge', t: 1 }, s => s.level === 1 && !s.lit],
    [78, 'catalyst', { catalyst: true, converted: 2 }, s => s.converted === 2],
    [118, 'made', { formed: 1, halves: 2 }, s => s.formed && s.left === 4],
    [86, 'made', { formed: 1 }, s => s.formed],
  ];
  for (const [z, name, set, test] of drive) {
    await H(p, z => { __chem.closeViews(); __chem.openInAction(z); }, z); await wait(400);
    ok(await H(p, n => !!document.querySelector(`#pgBody .scene[data-scene="${n}"][data-on] svg`), name), z + ' ' + name + ' scene drawn');
    const st = await H(p, s => __chem.sceneSet(s, '#pgBody .scene'), set);
    ok(st && test(st), z + ' ' + name + ' state ' + JSON.stringify(st));
    if (SHOTS && [7, 82, 78, 118].includes(z)) { await p.$eval('#pgBody .scene', e => e.scrollIntoView({ block: 'center' })); await wait(300); await p.screenshot({ path: SHOTS + `/r6-${name}-${z}.png` }); }
  }
  /* the alloy push from the buttons: with 1% carbon the layers stay pinned */
  await H(p, () => { __chem.closeViews(); __chem.openInAction(26); }); await wait(300);
  await H(p, () => { const r = document.querySelector('#pgBody .sc-pct'); r.value = 1; r.dispatchEvent(new Event('input')); });
  await p.click('#pgBody .sc-push'); await wait(900);
  ok((await H(p, () => __chem.sceneState('#pgBody .scene'))).pinned === true, 'alloy: push with carbon added, layers pinned');
  if (SHOTS) { await p.$eval('#pgBody .scene', e => e.scrollIntoView({ block: 'center' })); await wait(200); await p.screenshot({ path: SHOTS + '/r6-alloy-26.png' }); }
  /* every live element opens a working scene */
  const dead = await H(p, async () => { const out = []; const els = []; for (let z = 1; z <= 118; z++) { const u = __chem.elemUse(z); if (u && 'ACDIM'.includes(u.t)) els.push(z); }
    for (const z of els) { __chem.closeViews(); __chem.openInAction(z); await new Promise(r => setTimeout(r, 60)); const s = __chem.sceneState('#pgBody .scene'); if (!s || s.missing || s.z !== z) out.push(z); } return [els.length, out]; });
  ok(dead[0] === 70 && dead[1].length === 0, '70 live elements each open their scene ' + dead[1].join(','));
  /* the shelf and the table by use */
  await H(p, () => __chem.closeViews()); await p.click('.tab[data-tab="learn"]'); await wait(200);
  await p.click('[data-open="atwork"]'); await wait(300);
  ok(await H(p, () => document.querySelectorAll('#pgBody [data-action]').length) === 70, 'At work shelf lists 70 elements');
  if (SHOTS) { await p.screenshot({ path: SHOTS + '/r6-shelf.png' }); }
  await p.click('#pgBody [data-byuse]'); await wait(500);
  ok(await H(p, () => __chem.byUseOn() && document.querySelectorAll('#grid .cell.u-M').length === 26 && document.querySelectorAll('#grid .cell.u-I').length === 20), 'table coloured by use');
  await H(p, () => document.querySelector('#chips [data-fam="M"]').click()); await wait(200);
  ok(await H(p, () => document.querySelectorAll('#grid .cell:not(.dim)').length) === 26, 'Made, not mined chip picks 26');
  if (SHOTS) { await p.screenshot({ path: SHOTS + '/r6-table-by-use.png' }); }
  await H(p, () => document.querySelector('#chips [data-byuse="0"]').click()); await wait(200);
  ok(await H(p, () => !__chem.byUseOn() && document.querySelectorAll('#grid .cell.c-noble').length > 0), 'back to colour by family');
  ok(p.errs.length === 0, 'no errors in Every element at work: ' + p.errs.join(' | '));
  await p.ctx.close();
  /* 320 px and Reduce Motion */
  const q = await page(320, 640, { reducedMotion: true });
  await boot(q);
  await H(q, () => __chem.words()); await wait(300);
  for (const z of [7, 26, 82, 78, 118, 86]) {
    await H(q, z => { __chem.closeViews(); __chem.openInAction(z); }, z); await wait(300);
    const wide = await H(q, () => Array.from(document.querySelectorAll('#pgBody .scene *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => (e.className && e.className.baseVal) || e.textContent.slice(0, 30) || e.tagName).slice(0, 3));
    ok(!wide.length, '320 px scene for ' + z + ' fits ' + wide.join(','));
    const small = await H(q, () => Array.from(document.querySelectorAll('#pgBody .scene button')).filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length);
    ok(small === 0, '320 px scene for ' + z + ': buttons 44 px');
  }
  const wideCard = await H(q, () => { __chem.closeViews(); const out = []; for (const z of [1, 10, 26, 47, 79, 86, 118]) { __chem.openCard(z); document.querySelectorAll('#cFacts .upanel *').forEach(e => { if (e.getBoundingClientRect().right > innerWidth + 1) out.push(z); }); } return [...new Set(out)]; });
  ok(!wideCard.length, '320 px: use panels fit ' + wideCard.join(','));
  await H(q, () => { document.getElementById('cClose').click(); __chem.openInAction(7); }); await wait(300);
  await q.click('#pgBody .sc-play'); await wait(150);
  ok((await H(q, () => __chem.sceneState('#pgBody .scene'))).lit === 1, 'Reduce Motion: Play goes one stage on');
  ok(q.errs.length === 0, 'no errors at 320 px uses: ' + q.errs.join(' | '));
  await q.ctx.close();
}
/* ---------- 6. offline: the worker caches every file under its own prefix and leaves other apps alone ---------- */
{
  const p = await page(375, 812);
  await p.goto(BASE, { waitUntil: 'networkidle0' });
  await H(p, () => caches.open('other-app-v3').then(c => c.put('/other.txt', new Response('x'))));
  await p.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true), { timeout: 15000 });
  await H(p, () => navigator.serviceWorker.ready);
  await wait(1500);
  const keys = await H(p, () => caches.keys());
  ok(keys.includes(CNAME), 'cache ' + CNAME + ' made: ' + keys.join(','));
  ok(keys.includes('other-app-v3'), "another app's cache is kept");
  const n = await H(p, CNAME => caches.open(CNAME).then(c => c.keys()).then(k => k.length), CNAME);
  const sw = readFileSync(process.env.APP_DIR ? join(process.env.APP_DIR, 'sw.js') : new URL('../sw.js', import.meta.url), 'utf8'), shell = (sw.slice(sw.indexOf('const SHELL'), sw.indexOf('];')).match(/'\.\/[^']*'/g) || []).length;
  ok(n >= shell, 'every SHELL file cached (' + n + ' of ' + shell + ')');
  await p.setOfflineMode(true);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__chem && document.querySelectorAll('#grid .cell').length === 118, { timeout: 10000 }).catch(() => {});
  ok(await H(p, () => document.querySelectorAll('#grid .cell').length) === 118, 'works offline');
  await p.ctx.close();
}

/* ---------- 7. update: a new version waits for Update, then the old cache goes (needs a copy it can change) ---------- */
if (COPY && COPY_DIR) {
  const p = await page(375, 812);
  await p.goto(COPY, { waitUntil: 'networkidle0' });
  await H(p, () => caches.open('other-app-v3').then(c => c.put('/other.txt', new Response('x'))));
  await H(p, () => navigator.serviceWorker.ready);
  await p.reload({ waitUntil: 'networkidle0' });
  await p.waitForFunction(() => navigator.serviceWorker.controller, { timeout: 10000 });
  const swPath = join(COPY_DIR, 'sw.js'), coreSw = readFileSync(swPath, 'utf8');
  writeFileSync(swPath, coreSw.replace(`const VERSION = '${V}';`, `const VERSION = '${V}-test';`));
  try {
    await H(p, () => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await p.waitForFunction(() => !document.getElementById('update').hidden, { timeout: 15000 });
    ok(true, 'update bar shows');
    await p.click('#updateBtn');
    await p.waitForNavigation({ timeout: 15000 }).catch(() => {});
    await wait(1500);
    const keys = await H(p, () => caches.keys());
    ok(keys.includes(CNAME + '-test') && !keys.includes(CNAME), 'old cache gone, new one there: ' + keys.join(','));
    ok(keys.includes('other-app-v3'), "another app's cache survives an update");
  } finally { writeFileSync(swPath, coreSw); }
  await p.ctx.close();
}

await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
