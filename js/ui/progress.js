/* Progress: lessons learned, elements known (a small table shaded by how well you know each name), recent runs, backup. */
import { S, Store, VERSION, backup, restore } from '../engine/core.js';
import { BY, EL } from '../engine/elements.js';
import { LESSON, LESSONS, ZONE } from '../engine/lessons.js';
import { boxOf, due } from '../engine/srs.js';
import { learned } from './learn.js';
import { $, esc, onTab, toast } from './ui.js';

const level = z => { const b = Math.max(boxOf('find:' + z), boxOf('name:' + z)); return b >= 5 ? 3 : b >= 3 ? 2 : b >= 1 ? 1 : 0; };
export const knownCount = () => EL.filter(e => level(e.z) >= 1).length;
const MODE = { find: 'Find it', name: 'Name it', neigh: 'Neighbours', sprint: 'Sprint' };

export function paintProgress() {
  const nl = LESSONS.filter(l => learned(l.id)).length;
  let h = `<div class="stat"><div><b>${nl}/${LESSONS.length}</b><span>lessons learned</span></div><div><b>${knownCount()}</b><span>elements known</span></div>` +
    `<div><b>${S.streak.n || 0}</b><span>day${S.streak.n === 1 ? '' : 's'} in a row</span></div></div>`;
  h += `<h2>Elements you know</h2><p class="small">Darker green: you have named or found it correctly on more days apart. ${due('find:').length + due('name:').length} are due for review.</p><div class="mini" aria-hidden="true">`;
  const cells = Array(10 * 18).fill(null);
  EL.forEach(e => { cells[(e.y - 1) * 18 + e.x - 1] = e; });
  for (let r = 0; r < 10; r++) {
    if (r === 7) { h += '<i class="gap"></i>'; continue; }
    for (let c = 0; c < 18; c++) { const e = cells[r * 18 + c]; h += e ? `<i class="k${level(e.z)}" title="${esc(e.n)}"></i>` : '<i style="background:none"></i>'; }
  }
  h += '</div>';
  const runs = S.log.slice(-8).reverse();
  if (runs.length) {
    h += '<h2>Recent</h2><div class="card">' + runs.map(([d, kind, id, sc, of]) => {
      const name = kind === 'lesson' ? (LESSON[id] ? LESSON[id].name : id) : kind === 'check' ? 'Zone check: ' + (ZONE[id] ? ZONE[id].name : id) : kind === 'review' ? 'Daily review' : MODE[id] || id;
      return `<div class="item"><span class="grow"><span class="t">${esc(name)}</span><br><span class="s">${esc(d)}</span></span><span class="badge">${kind === 'game' && id === 'sprint' ? sc + ' found' : sc + ' / ' + of}</span></div>`;
    }).join('') + '</div>';
  }
  h += `<h2>Backup</h2><p class="small">Your progress is kept on this device only${Store.live ? '' : ' (and storage is blocked here, so it will not survive a reload: open Elements in Safari or Chrome, outside a private window)'}. Save a backup file now and then.</p>` +
    `<div class="btnrow"><button type="button" class="btn" id="bExport">Save a backup</button><label class="btn" style="display:flex;align-items:center;justify-content:center">Restore<input type="file" id="bImport" accept=".json,application/json" hidden></label></div>`;
  h += `<h2>About</h2><p class="small">Elements ${esc(VERSION)}. Element data from the PubChem Periodic Table (US National Library of Medicine). Font: Be Vietnam Pro (SIL Open Font License). © 2026 JohnBui765. All rights reserved.</p>`;
  $('#progressBody').innerHTML = h;
}
function exportBackup() {
  const data = JSON.stringify(backup(), null, 1), name = 'elements-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  const file = new File([data], name, { type: 'application/json' });
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(() => {}); return; }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function init() {
  onTab('progress', paintProgress);
  $('#progressBody').addEventListener('click', e => { if (e.target.id === 'bExport') exportBackup(); });
  $('#progressBody').addEventListener('change', e => {
    if (e.target.id !== 'bImport' || !e.target.files[0]) return;
    e.target.files[0].text().then(t => { restore(JSON.parse(t)); paintProgress(); toast('Backup restored and added to your progress.'); })
      .catch(err => toast('Could not restore: ' + (err && err.message ? err.message : err)));
  });
}
export { BY };
