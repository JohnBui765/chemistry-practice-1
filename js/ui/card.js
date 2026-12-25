/* The element card: a sheet with the element's name (IPA, read aloud), its atom and its facts.
   It says plainly where the planetary picture stops being true. */
import { openInAction, usePanelHTML } from './elemuses.js';
import { CAT, META, cfgPretty, groupLabel } from '../engine/elements.js';
import { gainOne, loseOne, showAtom, stopBuild, toggleBuild, toggleSubs } from './atom.js';
import { clearMarks } from './table.js';
import { $, esc, fmtNum } from './ui.js';
import { canSpeak, speak } from './voice.js';
import { wordFor } from '../engine/words.js';
import { BODY_ELS, MEET_ELS, USE_ELS, openUse, pagesFor } from './uses.js';
import { loadWords, openWord, wordsReady } from './words.js';

let open = null, openedAt = 0;   /* the tap that opens the card also sends a click a moment later: the scrim ignores it */
export const cardOpen = () => open;

const k2c = k => (k == null ? null : Math.round(k - 273.15));
function facts(e) {
  const f = [
    ['Atomic number', e.z],
    ['Atomic mass', e.m + (e.Ak === 'longest' ? ' *' : '')],
    [e.g ? 'Group' : 'Row', e.g ? e.g + ' (' + e.gr + ')' : groupLabel(e)],
    ['Period', e.p],
    ['Family', CAT[e.cat].one],
    ['Block', e.b + '-block'],
    ['At room temperature', e.pred ? 'unknown (expected ' + e.st + ')' : e.st],
    ['Electronegativity', e.en == null ? '—' : e.en],
    ['Melting point', e.mp == null ? '—' : fmtNum(k2c(e.mp)) + ' °C'],
    ['Boiling point', e.bp == null ? '—' : fmtNum(k2c(e.bp)) + ' °C'],
    ['Discovered', e.yr === 'Ancient' ? 'known since ancient times' : e.yr],
    ['Most ' + (e.Ak === 'common' ? 'common' : 'stable') + ' isotope', e.n.toLowerCase() + '-' + e.A]
  ];
  /* a label that is one of the words (melting point, electronegativity…) opens its entry */
  const lab = k => { const w = wordsReady() ? wordFor(k) : null; return w ? `<button type="button" class="wlink" data-word="${esc(w.key)}">${esc(k)}</button>` : `<span>${esc(k)}</span>`; };
  return `<div class="facts">${f.map(([k, v]) => `<div>${lab(k)}<b>${esc(v)}</b></div>`).join('')}</div>`;
}
/* the honest notes: where the picture is a simplification */
function notes(e) {
  const out = [];
  if (e.z > 20 && !e.pred) out.push(`<b>The 2, 8, 8 rule stops at calcium.</b> From element 21 the third shell fills up to 18 after the fourth shell has started, so ${esc(e.n.toLowerCase())} is ${e.sh.join(', ')}. Tap Subshells to see why.`);
  if (e.z === 24 || e.z === 29) out.push(`<b>An exception.</b> ${esc(e.n)} takes one electron from 4s to make its 3d subshell ${e.z === 24 ? 'half full' : 'full'}, which is more stable.`);
  if (e.z === 46) out.push('<b>An odd one.</b> Palladium is in period 5 but has no electron in shell 5: all 18 of its outer electrons sit in shell 4.');
  if (e.dis) out.push('<b>Not settled.</b> ' + esc(e.dis));
  if (e.pred) out.push('<b>Predicted.</b> Only a few atoms of this element have ever been made, and they last seconds or less, so its electron arrangement and state are predictions.');
  if (e.Ak === 'longest' && !e.pred) out.push(`<b>Radioactive.</b> ${esc(e.n)} has no stable isotope. The mass shown (*) is that of its longest-lived isotope, ${esc(e.n.toLowerCase())}-${e.A}.`);
  out.push('<b>A picture, not a photo.</b> Electrons do not really circle like planets. They are spread out in clouds called orbitals; the rings show how many electrons each shell holds.');
  return out.map(n => `<div class="note">${n}</div>`).join('');
}

export function openCard(e) {
  if (!wordsReady()) loadWords().then(() => { if (open === e) openCard(e); }, () => {});
  open = e; openedAt = performance.now();
  $('#cTile').className = 'tile c-' + e.cat;
  $('#cTile').innerHTML = `<span class="z">${e.z}</span>${esc(e.s)}`;
  $('#cName').textContent = e.n;
  $('#cIpa').textContent = e.ipa + (e.alt.length ? '  ·  also ' + e.alt.join(', ') : '');
  $('#cVi').textContent = 'Tên cũ: ' + e.vi;
  $('#cSay').hidden = !canSpeak();
  showAtom(e);
  const pages = pagesFor(e.z);
  $('#cFacts').innerHTML = (wordsReady() ? usePanelHTML(e) : `<p class="use">${esc(e.use)}</p>`) +
    pages.map(([lead, pg]) => `<div class="btnrow"><button type="button" class="btn" data-usepage="${pg.id}">${esc(lead)}: ${esc(pg.title.replace(/^[^:]+:\s*/, '').replace(/^./, c => c.toLowerCase()))}</button></div>`).join('') +
    `<div class="small">Electron configuration</div><div class="cfg" style="text-align:left">${esc(cfgPretty(e.cfg))}</div>` +
    facts(e) + notes(e) +
    `<p class="credit">Data: ${esc(META.source || 'PubChem')}. Names in IPA (British) and the older Vietnamese names were written for this app${e.ipaQ || e.viQ ? '; this one is still to be checked' : ''}.</p>`;
  $('#cBody').scrollTop = 0;
  $('#scrim').hidden = false;
  const c = $('#card');
  c.setAttribute('aria-hidden', 'false');
  c.classList.add('open');
}
export function closeCard() {
  if (!open) return;
  open = null;
  stopBuild();
  $('#card').classList.remove('open');
  $('#card').setAttribute('aria-hidden', 'true');
  $('#scrim').hidden = true;
  clearMarks();
}

export function init() {
  $('#cClose').addEventListener('click', closeCard);
  $('#scrim').addEventListener('click', () => { if (performance.now() - openedAt > 500) closeCard(); });
  $('#cSay').addEventListener('click', () => { if (open) speak(open.n); });
  $('#aBuild').addEventListener('click', toggleBuild);
  $('#aLose').addEventListener('click', loseOne);
  $('#aGain').addEventListener('click', gainOne);
  $('#aSub').addEventListener('click', toggleSubs);
  $('#cFacts').addEventListener('click', ev => {
    const u = ev.target.closest('[data-usepage]'); if (u) { closeCard(); openUse(u.dataset.usepage); }
    const a = ev.target.closest('[data-action]'); if (a) { closeCard(); openInAction(+a.dataset.action); }
    const w = ev.target.closest('[data-word]'); if (w) { closeCard(); openWord(w.dataset.word); }
  });
  addEventListener('keydown', ev => { if (ev.key === 'Escape') closeCard(); });
}
