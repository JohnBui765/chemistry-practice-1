/* Every element at work (elements-v6): the most common use of each of the 118 elements, from data/element-uses.json.
   The card shows a "Most common use" panel: the use, the substance actually used, a share bar where a source gives one,
   where the figure comes from, and marks for a use that rests on one source or where sources disagree.
   Five templates have a live scene ("See it in action"): factory flow, alloy mixer, battery, catalyst, made not mined. */
import { BY } from '../engine/elements.js';
import { closeViews, esc, pushView, showTab } from './ui.js';
import { setByUse } from './table.js';
import { sceneHTML } from './scenes.js';
import { EUSE, whenWords } from './words.js';

export const TEMPLATE_SCENE = { I: 'flow', A: 'alloy', D: 'battery', C: 'catalyst', M: 'made' };
export const elemUse = z => (EUSE ? EUSE.el[z - 1] : null);
export const templateName = t => (EUSE ? EUSE.meta.templates[t] : t);
export const isLive = u => !!(u && TEMPLATE_SCENE[u.t]);

/* the share bar: the parts a source gives, and the rest as "other" */
function shareHTML(sh) {
  const sum = sh.parts.reduce((a, p) => a + p[1], 0);
  const parts = sh.parts.map((p, i) => `<span class="usp${i ? ' u2' : ''}" style="width:${p[1]}%"><b>${p[1]}%</b>&nbsp;${esc(p[0])}</span>`).join('') +
    (sum < 100 ? `<span class="usp uo" style="width:${100 - sum}%">other</span>` : '');
  /* a bar too narrow to hold its label still says it in the list under it */
  return `<div class="ushare" role="img" aria-label="${esc(sh.scope + ': ' + sh.parts.map(p => p[1] + '% ' + p[0]).join(', '))}">${parts}</div>` +
    (sh.parts.some(p => p[1] < 30) ? `<p class="small ulist">${sh.parts.map(p => `${p[1]}% ${esc(p[0])}`).join(' · ')}</p>` : '') +
    `<p class="small">${esc(sh.scope)} · source: ${esc(sh.src)}</p>`;
}
function sourcesHTML(list) {
  const seen = new Set(), out = [];
  list.forEach(s => { if (!seen.has(s.name)) { seen.add(s.name); out.push(`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`); } });
  return `<p class="small usrc">Sources: ${out.join(' · ')}</p>`;
}
export function usePanelHTML(e) {
  const u = elemUse(e.z);
  if (!u) return `<p class="use">${esc(e.use)}</p>`;
  const research = u.t === 'M';
  const label = e.z === 86 ? 'A hazard, not a use' : 'Most common use';
  let h = `<div class="upanel" data-upanel="${u.z}"><div class="ulab">${label}</div><p class="ubig">${esc(u.use)}</p>`;
  if (!research) h += `<p class="small">Used as: ${esc(u.form)}</p>`;
  if (u.share) h += shareHTML(u.share);
  const pills = [];
  if (u.one) pills.push('<span class="upill">One source</span>');
  if (u.dispute) pills.push('<span class="upill">Sources disagree</span>');
  if (u.unranked) pills.push('<span class="upill">Not ranked</span>');
  pills.push(`<span class="upill quiet">${esc(templateName(u.t))}</span>`);
  h += `<div class="upills">${pills.join('')}</div>`;
  if (research && u.made) {
    const m = u.made;
    h += `<p class="small">${m.research_use ? 'Scientists use it for ' + esc(m.research_use) + '. ' : ''}${m.amount ? esc(m.amount[0].toUpperCase() + m.amount.slice(1)) + '. ' : ''}` +
      `Its ${esc(m.isotope)} has a half-life of ${esc(m.half_life.text)}.</p>`;
  }
  if (u.dispute) h += `<div class="note"><b>Sources disagree.</b> ${esc(u.dispute.replace(/^Sources disagree:\s*/i, ''))}</div>`;
  if (u.unranked) h += '<div class="note"><b>Not ranked.</b> No source we read says which of its uses is biggest, so both are given.</div>';
  if (u.hazard) h += `<div class="note"><b>${e.z === 86 ? 'Why it matters.' : 'Take care.'}</b> ${esc(u.hazard)}</div>`;
  if (!research && u.next) h += `<p class="small">Next biggest: ${esc(u.next)}</p>`;
  if (u.see) h += `<p class="small">Where you might see it: ${esc(u.see)}</p>`;
  if (u.card !== 'MAIN') h += `<p class="small">Also: ${esc(e.use)}</p>`;
  if (isLive(u)) h += `<div class="btnrow"><button type="button" class="btn primary" data-action="${u.z}">See it in action</button></div>`;
  return h + sourcesHTML(u.sources.concat(research && u.made ? u.made.sources || [] : [])) + '</div>';
}

/* the In action page: the element's scene, with its main use above it */
export function openInAction(z) {
  whenWords(() => {
    const u = elemUse(z), e = BY(z);
    if (!isLive(u)) return;
    const h = `<h1 style="margin-top:12px">${esc(e.n)}</h1><p class="small">${esc(u.use)}</p>` + sceneHTML(TEMPLATE_SCENE[u.t], { z }) +
      sourcesHTML(['made', 'flow', 'alloy', 'battery', 'catalyst'].reduce((l, k) => l.concat(u[k] && u[k].sources ? u[k].sources : []), u.sources)) +
      '<p class="small">Numbers come from the sources named. Shares are for the year and place given.</p>';
    pushView(e.n + ' at work', h);
  });
}
/* the shelf: each live template with its elements, and a way to colour the table by use */
export function openAtWork() {
  whenWords(() => {
    const live = EUSE.meta.live, all = EUSE.el;
    let h = '<h1 style="margin-top:12px">Every element at work</h1><p class="small">The most common use of each element today, by amount used. ' +
      'Each element card shows it with its source. Five kinds of use have a live scene here; the rest come later.</p>' +
      '<div class="btnrow"><button type="button" class="btn" data-byuse="1">Colour the table by use</button></div>';
    live.forEach(t => {
      const els = all.filter(u => u.t === t);
      h += `<h2>${esc(templateName(t))} <span class="small">· ${els.length}</span></h2><div class="card">` + els.map(u => {
        const e = BY(u.z);
        return `<button type="button" class="item" data-action="${u.z}"><span class="dot u-${t}">${esc(e.s)}</span><span class="grow"><span class="t">${esc(e.n)}</span><br><span class="s">${esc(u.use)}</span></span><span class="chev">›</span></button>`;
      }).join('') + '</div>';
    });
    const later = all.filter(u => !live.includes(u.t)).length;
    h += `<p class="small">${later} more elements have their use on their card, with a scene still to come.</p>`;
    pushView('At work', h, body => body.addEventListener('click', e => {
      const a = e.target.closest('[data-action]'); if (a) openInAction(+a.dataset.action);
      if (e.target.closest('[data-byuse]')) { closeViews(); showTab('table'); setByUse(true); }
    }));
  });
}
export function init() { /* data loads with the word lists (words.js) */ }
