/* Spaced repetition, as in Drill: item level, boxes [0, 1, 3, 7, 21] days.
   S.srs[key] = [box, 'YYYY-MM-DD' due]; box 5 = retired. A wrong answer goes back to box 0, due today. */
import { S, addDays, today } from './core.js';

export const INTERVALS = [0, 1, 3, 7, 21], RETIRED = 5, SRS_MAX = 5000;

export function srsUpdate(key, ok) {
  const t = today(), e = S.srs[key], box = e ? e[0] : 0;
  const next = !ok ? [0, t] : box >= 4 ? [RETIRED, t] : [box + 1, addDays(t, INTERVALS[box + 1])];
  S.srs[key] = next;
  prune();
  return next;
}
/* items due today or earlier, oldest first */
export function due(prefix) {
  const t = today();
  return Object.keys(S.srs).filter(k => (!prefix || k.indexOf(prefix) === 0) && S.srs[k][0] < RETIRED && S.srs[k][1] <= t)
    .sort((a, b) => (S.srs[a][1] < S.srs[b][1] ? -1 : S.srs[a][1] > S.srs[b][1] ? 1 : S.srs[a][0] - S.srs[b][0]));
}
export const boxOf = key => (S.srs[key] ? S.srs[key][0] : -1);
function prune() {
  const keys = Object.keys(S.srs);
  if (keys.length <= SRS_MAX) return;
  keys.sort((a, b) => (S.srs[b][0] - S.srs[a][0]) || (S.srs[a][1] < S.srs[b][1] ? 1 : -1));
  keys.slice(0, keys.length - SRS_MAX).forEach(k => { delete S.srs[k]; });
}
