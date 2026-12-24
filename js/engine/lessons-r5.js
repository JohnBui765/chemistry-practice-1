/* Zone 9 (elements-v5): The chemistry of the body. No DOM.
   Its Key move questions are hands-on: kind 'scene' names a live scene (ui/scenes.js) and a goal, a list of
   conditions on the scene's state that must all hold when the student taps Check. solve is a state that meets
   the goal; only the tests use it. The numbers are in FACTS, each from the sources in data/scene-facts.json.
   Educational chemistry only: not medical advice, no doses. */
import { pick, rnd, shuffle } from './core.js';
import { atomsOf } from './lessons-r4.js';

function choice(prompt, answer, others, extra) {
  const seen = new Set([answer]), list = [answer];
  shuffle(others).forEach(o => { if (!seen.has(o) && list.length < 4) { seen.add(o); list.push(o); } });
  return Object.assign({ kind: 'choice', prompt, answer, choices: shuffle(list) }, extra || {});
}
const num = (prompt, answer, extra) => Object.assign({ kind: 'num', prompt, answer }, extra || {});
const scene = (prompt, sceneName, goal, solve, answer, extra) => Object.assign({ kind: 'scene', prompt, scene: sceneName, goal, solve, answer }, extra || {});

/* ---------- the numbers the scenes use (sources: data/scene-facts.json) ---------- */
export const FACTS = {
  rest: -70, threshold: -55, peak: 30,            /* mV, OpenStax A&P 12.4 */
  pumpNa: 3, pumpK: 2,                            /* per ATP, OpenStax A&P 3.1 */
  hbSites: 4, p50: 26.8, hill: 2.8,               /* OpenStax A&P 22.5; LibreTexts biochemistry */
  po2Lungs: 100, po2Tissue: 40,                   /* mmHg, OpenStax A&P 22.4 */
  coTimes: 200,                                   /* "more than 200 times", ATSDR */
  caRate: 1e6,                                    /* carbonic anhydrase, reactions per second, LibreTexts (Bertini) */
  t4: 4, t3: 3,                                   /* OpenStax A&P 17.4 */
  hydroxyapatite: 'Ca₁₀(PO₄)₆(OH)₂', fluorapatite: 'Ca₁₀(PO₄)₆F₂'
};
/* body by mass (percent; LibreTexts De Anza, from OpenStax A&P Table 2.1) */
export const BODY_MASS = { O: 65.0, C: 18.5, H: 9.5, N: 3.2, Ca: 1.5, P: 1.0 };
const AR_B = { O: 16, C: 12, H: 1, N: 14, Ca: 40, P: 31 };
/* by number of atoms: worked out here from the mass table (no source prints it), percent of these six */
export function bodyAtoms() {
  const n = Object.fromEntries(Object.entries(BODY_MASS).map(([k, m]) => [k, m / AR_B[k]])), t = Object.values(n).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.round(v / t * 1000) / 10]));
}
/* haemoglobin: fraction of sites carrying O₂ at a partial pressure p (mmHg), Hill equation */
export const saturation = p => (p <= 0 ? 0 : p ** FACTS.hill / (p ** FACTS.hill + FACTS.p50 ** FACTS.hill));
/* sites carrying O₂ when co sites hold carbon monoxide (CO stays put; the scene says the rest also let go less easily) */
export const o2Sites = (p, co) => Math.min(FACTS.hbSites - co, Math.round(saturation(p) * (FACTS.hbSites - co)));
/* thyroid hormone from the four iodine positions [3, 5 on the inner ring; 3', 5' on the outer ring] */
export function hormoneName(sites) {
  const n = sites.filter(Boolean).length;
  if (n === 4) return 'T4';
  if (n === 3) return sites[0] && sites[1] ? 'T3' : 'reverse T3';
  return n ? 'not a thyroid hormone' : 'no iodine';
}
/* does the scene state meet every condition of the goal? */
export function meets(goal, st) {
  return !!st && goal.every(g => {
    const v = st[g.key];
    if ('eq' in g) return v === g.eq;
    if ('min' in g && !(v >= g.min)) return false;
    if ('max' in g && !(v <= g.max)) return false;
    return true;
  });
}

const atomsHA = atomsOf(FACTS.hydroxyapatite);
export const ZONES_R5 = [{ id: 'body', name: 'The chemistry of the body', vi: 'Hoá học trong cơ thể', lessons: ['signals', 'proteins', 'bones'] }];
export const LESSONS_R5 = [
  {
    id: 'signals', zone: 'body', name: 'Ions as signals: Na⁺, K⁺ and Ca²⁺',
    idea: 'Nerves and muscles work by moving ions. Na⁺ rushing into a nerve cell makes the signal; Ca²⁺ released inside a muscle makes it contract.',
    points: [
      'At rest the inside of a nerve cell is about −70 mV. More Na⁺ is outside and more K⁺ is inside.',
      'A signal opens Na⁺ channels: Na⁺ rushes in and the inside rises to about +30 mV. Then K⁺ flows out and the voltage falls back.',
      'Over time the sodium–potassium pump keeps the difference: each ATP moves 3 Na⁺ out and 2 K⁺ in.',
      'In a muscle, the signal releases Ca²⁺ from its store. Ca²⁺ lets the filaments slide, and pumping it back lets the muscle relax.',
      'This page explains the chemistry. It is not medical advice.'],
    pic: { t: 'scene', s: 'nerve' }, cap: 'Tap Fire: watch the ions cross and the voltage change',
    make(stage) {
      if (stage === 1) {
        const k = rnd(1, 3);
        return pick([
          () => scene(`Run the pump until ${3 * k} Na⁺ ions have left the cell.`, 'nerve', [{ key: 'naOut', eq: 3 * k }], { pumps: k }, `${k} pump cycle${k > 1 ? 's' : ''}, ${3 * k} Na⁺ out`, { why: `Each cycle moves 3 Na⁺ out, so ${k} cycle${k > 1 ? 's' : ''}.` }),
          () => scene('Fire the nerve, then tap Check.', 'nerve', [{ key: 'fired', min: 1 }], { fire: 1 }, 'one signal sent', { why: 'Na⁺ rushes in, then K⁺ flows out.' }),
          () => scene('Send the nerve signal to the muscle and let it contract.', 'muscle', [{ key: 'contracted', eq: true }], { t: 0.55 }, 'a contracted muscle', { why: 'Ca²⁺ released from its store lets the filaments slide.' })
        ])();
      }
      const n = rnd(2, 5);
      if (stage === 2) return pick([
        () => num(`The pump runs ${n} times. How many Na⁺ ions does it move out? (${n} × 3)`, 3 * n, { hint: '3 Na⁺ out for each ATP' }),
        () => num(`The pump runs ${n} times. How many K⁺ ions does it move in? (${n} × 2)`, 2 * n, { hint: '2 K⁺ in for each ATP' }),
        () => num('A nerve cell rests at −70 mV and the signal peaks at +30 mV. By how many millivolts does the voltage rise?', 100, { hint: '30 − (−70) = ?' })
      ])();
      const kinds = [
        () => choice('Which ion rushes into a nerve cell when a signal arrives?', 'Na⁺', ['K⁺', 'Ca²⁺', 'Cl⁻'], { why: 'The Na⁺ channels open first.' }),
        () => choice('Which ion flows out and brings the voltage back down?', 'K⁺', ['Na⁺', 'Ca²⁺', 'Fe²⁺'], { why: 'K⁺ channels open after the peak.' }),
        () => choice('Which ion makes a muscle contract?', 'Ca²⁺', ['Na⁺', 'K⁺', 'I⁻'], { why: 'Ca²⁺ released from its store lets the filaments slide.' }),
        () => choice('What does each cycle of the sodium–potassium pump use?', 'One ATP', ['One glucose', 'One oxygen molecule', 'Nothing']),
        () => num(`How many ions does the pump move in all in ${n} cycles?`, 5 * n, { why: `${n} × (3 + 2) = ${5 * n}.` }),
        () => choice('At rest, where is there more Na⁺?', 'Outside the cell', ['Inside the cell', 'The same on both sides']),
        () => num('About how many millivolts is the inside of a resting nerve cell below zero?', 70, { why: 'The resting potential is about −70 mV.' })
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 7000 } : {});
    }
  },
  {
    id: 'proteins', zone: 'body', name: 'Metals inside proteins: iron and zinc',
    idea: 'Metal ions do jobs inside proteins. Fe²⁺ in haem holds oxygen; Zn²⁺ in carbonic anhydrase speeds up the reaction that carries CO₂ away.',
    points: [
      'Haemoglobin has 4 haem groups, each with one Fe²⁺ that can hold one O₂: Hb + 4O₂ ⇌ Hb(O₂)₄.',
      'In the lungs (about 100 mmHg of oxygen) nearly every site fills; in resting muscle (about 40 mmHg) some let go. The S-shaped curve shows how.',
      'Carbon monoxide binds the same sites more than 200 times more strongly than oxygen, and stays. That is why it is dangerous.',
      'Zn²⁺ in carbonic anhydrase turns CO₂ + H₂O into H⁺ + HCO₃⁻ about a million times a second.',
      'This page explains the chemistry. It is not medical advice.'],
    pic: { t: 'scene', s: 'hb' }, cap: 'Move the oxygen slider; switch carbon monoxide on',
    make(stage) {
      if (stage === 1) {
        return pick([
          () => scene('Set the oxygen level so that all 4 sites carry O₂.', 'hb', [{ key: 'o2', eq: 4 }, { key: 'co', eq: 0 }], { p: 100, co: 0 }, 'about 100 mmHg, as in the lungs', { why: 'At lung oxygen levels nearly every site fills.' }),
          () => scene('Set the oxygen level so that only 2 of the 4 sites carry O₂.', 'hb', [{ key: 'o2', eq: 2 }, { key: 'co', eq: 0 }], { p: 27, co: 0 }, 'about 27 mmHg', { why: 'Half full is near 27 mmHg (the P50).' }),
          () => scene('Let carbon monoxide take one site, then set lung oxygen (100 mmHg).', 'hb', [{ key: 'co', eq: 1 }, { key: 'p', min: 95 }], { p: 100, co: 1 }, 'CO on one site, oxygen at 100 mmHg', { why: 'Even at lung oxygen levels, the site CO holds cannot carry O₂.' }),
          () => scene('Switch the zinc enzyme on and let 3 CO₂ molecules react.', 'zinc', [{ key: 'enzyme', eq: true }, { key: 'converted', min: 3 }], { enzyme: true, converted: 3 }, 'the enzyme on, 3 conversions', { why: 'Zn²⁺ at the active site makes the reaction fast.' })
        ])();
      }
      if (stage === 2) {
        const k = rnd(2, 6);
        return pick([
          () => num(`One haemoglobin molecule can carry 4 O₂. How many O₂ can ${k} molecules carry? (${k} × 4)`, 4 * k, { hint: '4 sites each' }),
          () => num(`Carbon monoxide holds ${k > 3 ? 1 : k - 1} of the 4 sites. How many sites are left for O₂?`, 4 - (k > 3 ? 1 : k - 1), { hint: '4 − ?' })
        ])();
      }
      const kinds = [
        () => choice('Which ion is at the centre of each haem group?', 'Fe²⁺', ['Fe³⁺', 'Zn²⁺', 'Mg²⁺'], { why: 'Haem holds Fe²⁺; iron(III) cannot hold O₂.' }),
        () => choice('Which ion is at the active site of carbonic anhydrase?', 'Zn²⁺', ['Fe²⁺', 'Na⁺', 'Ca²⁺']),
        () => choice('What does carbonic anhydrase turn CO₂ and water into?', 'H⁺ and HCO₃⁻', ['Glucose and O₂', 'CO and H₂', 'H₂CO₃ only, slowly']),
        () => choice('Why is carbon monoxide dangerous?', 'It binds haem far more strongly than O₂ and stays', ['It is acidic', 'It dissolves iron', 'It has a strong smell']),
        () => num('How many haem groups are in one haemoglobin molecule?', 4),
        () => choice('Where do the haem sites fill with oxygen?', 'In the lungs', ['In resting muscle', 'In the stomach', 'In the bones'])
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 7000 } : {});
    }
  },
  {
    id: 'bones', zone: 'body', name: 'Bones, teeth and hormones: Ca, P, F and I',
    idea: 'Bones and teeth are an ionic mineral, hydroxyapatite. Fluoride can swap into it and make it resist acid. Iodine is built into the thyroid hormones.',
    points: [
      'Hydroxyapatite is Ca₁₀(PO₄)₆(OH)₂: 10 Ca²⁺, 6 PO₄³⁻ and 2 OH⁻, so the charges balance: 20+ and 20−.',
      'Acid from bacteria dissolves some of it. F⁻ can take the place of OH⁻ to make fluorapatite, Ca₁₀(PO₄)₆F₂, which resists acid better.',
      'Thyroxine (T4) carries 4 iodine atoms and T3 carries 3. The iodine comes from food, for example iodised salt.',
      'By mass the body is mostly O, C, H and N, with Ca and P next. By number of atoms, H comes first.',
      'This page explains the chemistry. It is not medical advice.'],
    pic: { t: 'scene', s: 'enamel' }, cap: 'Run an acid attack, with and without fluoride',
    make(stage) {
      if (stage === 1) {
        return pick([
          () => scene('Build thyroxine (T4): put iodine on every position.', 'iodine', [{ key: 'name', eq: 'T4' }], { sites: [1, 1, 1, 1] }, 'iodine on all 4 positions', { why: 'T4 has 4 iodine atoms.' }),
          () => scene('Make T3: three iodine atoms, both on the inner ring.', 'iodine', [{ key: 'name', eq: 'T3' }], { sites: [1, 1, 1, 0] }, 'both inner positions and one outer', { why: 'T3 keeps both inner iodines; with one inner iodine missing it is reverse T3.' }),
          () => scene('Swap fluoride into the enamel, then run 2 acid attacks.', 'enamel', [{ key: 'fluoride', eq: true }, { key: 'attacks', min: 2 }], { fluoride: true, attacks: 2 }, 'fluoride on, two attacks', { why: 'Fluorapatite loses less to the same acid.' }),
          () => scene('Show the body by number of atoms.', 'bodyels', [{ key: 'mode', eq: 'atoms' }], { mode: 'atoms' }, 'the "by number of atoms" view', { why: 'Hydrogen atoms are light, so there are many of them.' })
        ])();
      }
      if (stage === 2) return pick([
        () => num('Hydroxyapatite is Ca₁₀(PO₄)₆(OH)₂. How many calcium ions are in one formula unit?', 10, { hint: 'Read the small number after Ca' }),
        () => num('Ten Ca²⁺ ions carry how many positive charges? (10 × 2)', 20, { hint: '2 each' }),
        () => num('Six PO₄³⁻ and two OH⁻: how many negative charges in all? (6 × 3 + 2)', 20, { hint: 'They must balance the 20+ of calcium' })
      ])();
      const kinds = [
        () => num(`How many oxygen atoms are in hydroxyapatite, ${FACTS.hydroxyapatite}?`, atomsHA.O, { why: '6 × 4 + 2 = 26.' }),
        () => num(`How many atoms are in one formula unit of hydroxyapatite, ${FACTS.hydroxyapatite}?`, Object.values(atomsHA).reduce((a, b) => a + b, 0), { why: '10 Ca + 6 P + 26 O + 2 H = 44.' }),
        () => choice('Which ion does fluoride replace in tooth enamel?', 'OH⁻', ['Ca²⁺', 'PO₄³⁻', 'H⁺'], { why: 'F⁻ and OH⁻ have the same charge and a similar size.' }),
        () => num('How many iodine atoms are in thyroxine (T4)?', 4),
        () => choice('Which element makes up most of the body by mass?', 'Oxygen', ['Carbon', 'Hydrogen', 'Calcium'], { why: 'About 65% by mass, mostly in water.' }),
        () => choice('Which element has the most atoms in the body?', 'Hydrogen', ['Oxygen', 'Carbon', 'Nitrogen'], { why: 'Hydrogen atoms are the lightest, so 9.5% by mass is the most atoms.' }),
        () => choice('Which of these is not one of the six elements that make up about 99% of the body\'s mass?', pick(['Iron', 'Zinc', 'Iodine', 'Sodium']), ['Oxygen', 'Carbon', 'Hydrogen', 'Nitrogen', 'Calcium', 'Phosphorus'])
      ];
      return Object.assign(pick(kinds)(), stage === 4 ? { target: 7000 } : {});
    }
  }
];
