"""Builds data/elements.json for Elements (CHEMISTRY-PRACTICE-1).

Sources (see README "Data"):
  pubchem-periodictable.csv  PubChem Periodic Table, https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV
                             (US National Library of Medicine; free to use, credited in the app)
  names.json                 written for the app: British names, IPA, older Vietnamese names, one line on where you meet it
  ISOTOPE (below)            mass number of the most common isotope (elements found in nature), from IUPAC/CIAAW
                             isotopic abundances; for the rest, the mass number of the isotope PubChem gives the mass of
Run:  python3 make_elements.py OUT_DIR
"""
import csv, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'data')

# Most common (most abundant) isotope of each element found in nature with a standard atomic weight.
ISOTOPE = {1: 1, 2: 4, 3: 7, 4: 9, 5: 11, 6: 12, 7: 14, 8: 16, 9: 19, 10: 20, 11: 23, 12: 24, 13: 27, 14: 28, 15: 31,
           16: 32, 17: 35, 18: 40, 19: 39, 20: 40, 21: 45, 22: 48, 23: 51, 24: 52, 25: 55, 26: 56, 27: 59, 28: 58,
           29: 63, 30: 64, 31: 69, 32: 74, 33: 75, 34: 80, 35: 79, 36: 84, 37: 85, 38: 88, 39: 89, 40: 90, 41: 93,
           42: 98, 44: 102, 45: 103, 46: 106, 47: 107, 48: 114, 49: 115, 50: 120, 51: 121, 52: 130, 53: 127, 54: 132,
           55: 133, 56: 138, 57: 139, 58: 140, 59: 141, 60: 142, 62: 152, 63: 153, 64: 158, 65: 159, 66: 164,
           67: 165, 68: 166, 69: 169, 70: 174, 71: 175, 72: 180, 73: 181, 74: 184, 75: 187, 76: 192, 77: 193,
           78: 195, 79: 197, 80: 202, 81: 205, 82: 208, 83: 209, 90: 232, 91: 231, 92: 238}

CAT = {'Alkali metal': 'alkali', 'Alkaline earth metal': 'alkaline', 'Transition metal': 'transition',
       'Post-transition metal': 'post', 'Metalloid': 'metalloid', 'Nonmetal': 'nonmetal', 'Halogen': 'halogen',
       'Noble gas': 'noble', 'Lanthanide': 'lanthanide', 'Actinide': 'actinide'}
CORE = {'He': '1s2', 'Ne': '1s2 2s2 2p6', 'Ar': '1s2 2s2 2p6 3s2 3p6',
        'Kr': '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6',
        'Xe': '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6',
        'Rn': '1s2 2s2 2p6 3s2 3p6 3d10 4s2 4p6 4d10 5s2 5p6 4f14 5d10 6s2 6p6'}
L = 'spdf'
NOBLE_Z = {'He': 2, 'Ne': 10, 'Ar': 18, 'Kr': 36, 'Xe': 54, 'Rn': 86}
# Lawrencium: PubChem gives 6d1; measurements (Sato et al., Nature 2015) point to 7p1. Shown as 7p1, marked disputed.
OVERRIDE_CFG = {103: '[Rn]5f14 7s2 7p1'}
DISPUTED = {103: 'Measurements suggest 7s² 7p¹; older tables give 6d¹.'}


def parts(cfg):
    """'[Ar]4s2 3d6' -> [(n, l, count)] in n, then l order, with the core expanded."""
    cfg = re.sub(r'\(.*?\)', '', cfg).strip()
    m = re.match(r'\[(\w+)\]\s*(.*)', cfg)
    if m:
        cfg = CORE[m.group(1)] + ' ' + m.group(2)
    out = {}
    for n, l, c in re.findall(r'(\d)([spdf])(\d+)', cfg):
        out[(int(n), L.index(l))] = out.get((int(n), L.index(l)), 0) + int(c)
    return sorted((n, l, c) for (n, l), c in out.items())


def short(cfg):
    """The noble-gas form, cleaned: '[Ar] 3d6 4s2' (n order, as Vietnamese and British books write it)."""
    cfg = re.sub(r'\(.*?\)', '', cfg).strip()
    m = re.match(r'\[(\w+)\]\s*(.*)', cfg)
    core = '[' + m.group(1) + '] ' if m else ''
    rest = m.group(2) if m else cfg
    ps = sorted((int(n), L.index(l), int(c)) for n, l, c in re.findall(r'(\d)([spdf])(\d+)', rest))
    return (core + ' '.join(f'{n}{L[l]}{c}' for n, l, c in ps)).strip()


def group_of(z):
    if z == 1: return 1
    if z == 2: return 18
    for start, end in ((3, 10), (11, 18)):
        if start <= z <= end:
            return [1, 2, 13, 14, 15, 16, 17, 18][z - start]
    for start in (19, 37):
        if start <= z <= start + 17:
            return z - start + 1
    for start in (55, 87):
        i = z - start
        if not 0 <= i <= 31: continue
        if i < 2: return i + 1
        if i == 2: return 3                     # La, Ac in group 3
        if 3 <= i <= 16: return None            # Ce–Lu, Th–Lr: the f rows
        return i - 13                            # Hf (72) -> 4 … Rn (86) -> 18
    raise ValueError(z)


def period_of(z):
    for p, last in enumerate((2, 10, 18, 36, 54, 86, 118), start=1):
        if z <= last:
            return p


def to_num(v):
    if v in ('', None): return None
    try:
        f = float(v)
        return int(f) if f == int(f) and '.' not in str(v) else f
    except ValueError:
        return None


ROMAN = {1: 'IA', 2: 'IIA', 3: 'IIIB', 4: 'IVB', 5: 'VB', 6: 'VIB', 7: 'VIIB', 8: 'VIIIB', 9: 'VIIIB', 10: 'VIIIB',
         11: 'IB', 12: 'IIB', 13: 'IIIA', 14: 'IVA', 15: 'VA', 16: 'VIA', 17: 'VIIA', 18: 'VIIIA'}


def main():
    names = json.load(open(os.path.join(HERE, 'names.json'), encoding='utf-8'))
    rows = list(csv.DictReader(open(os.path.join(HERE, 'pubchem-periodictable.csv'), encoding='utf-8')))
    assert len(rows) == 118
    out = []
    for r in rows:
        z = int(r['AtomicNumber'])
        nm = names[str(z)]
        raw = OVERRIDE_CFG.get(z, r['ElectronConfiguration'])
        ps = parts(raw)
        total = sum(c for _, _, c in ps)
        assert total == z, (z, raw, total)
        shells = [0] * max(n for n, _, _ in ps)
        for n, _, c in ps:
            shells[n - 1] += c
        g, p = group_of(z), period_of(z)
        assert p == len(shells) or (z == 46 and len(shells) == 4), (z, p, shells)
        if g is None:
            x, y = (z - 58 + 4 if z < 90 else z - 90 + 4), (9 if z < 90 else 10)
            block = 'f'
        else:
            x, y = g, p
            block = 's' if g <= 2 or z == 2 else 'p' if g >= 13 else 'd'
        mass = r['AtomicMass']
        a = ISOTOPE.get(z)
        akind = 'common'
        if a is None:
            a, akind = round(float(mass)), 'longest'
        state = r['StandardState'].replace('Expected to be a ', '').lower()
        yr = r['YearDiscovered']
        e = {
            'z': z, 's': r['Symbol'], 'n': nm['en'], 'alt': nm.get('alt', []), 'ipa': nm['ipa'], 'vi': nm['vi'],
            'use': nm['use'], 'm': mass, 'cat': CAT[r['GroupBlock']], 'g': g, 'gr': ROMAN.get(g), 'p': p, 'b': block,
            'x': x, 'y': y, 'cfg': short(raw), 'sh': shells, 'A': a, 'Ak': akind,
            'st': state, 'en': to_num(r['Electronegativity']), 'ie': to_num(r['IonizationEnergy']),
            'mp': to_num(r['MeltingPoint']), 'bp': to_num(r['BoilingPoint']),
            'yr': yr if yr == 'Ancient' else int(yr),
        }
        if z >= 104: e['pred'] = 1
        if z in DISPUTED: e['dis'] = DISPUTED[z]
        if nm.get('ipaUnsure'): e['ipaQ'] = 1
        if nm.get('viUnsure'): e['viQ'] = 1
        out.append(e)
    # checks: every grid cell used once, shells add up, the 2,8,8 rule holds exactly up to calcium
    cells = {(e['x'], e['y']) for e in out}
    assert len(cells) == 118
    for e in out[:20]:
        rule, left = [], e['z']
        for cap in (2, 8, 8, 2):
            rule.append(min(cap, left)); left -= rule[-1]
        assert [s for s in rule if s] == e['sh'], (e['s'], e['sh'])
    os.makedirs(OUT, exist_ok=True)
    meta = {'source': 'PubChem Periodic Table (pubchem.ncbi.nlm.nih.gov), US National Library of Medicine',
            'mass': 'Atomic mass as PubChem gives it; for elements with no stable isotope, the mass of the longest-lived isotope'}
    with open(os.path.join(OUT, 'elements.json'), 'w', encoding='utf-8') as f:
        json.dump({'meta': meta, 'el': out}, f, ensure_ascii=False, separators=(',', ':'))
    print('wrote', len(out), 'elements')


if __name__ == '__main__':
    main()
