/* Worksheets: printable A4 PDFs written by this file, with no library (Drill's PDF writer, extended).
   Helvetica and Helvetica-Bold are among the 14 fonts every PDF reader has, so no font is embedded. Their WinAnsi
   encoding lacks −, superscripts and subscripts: the minus is drawn as a line, and ⁺ ² ₁₁ are set small, raised or lowered.
   Everything is in PDF points (1/72 inch) from the page's BOTTOM-left corner. */
import { withSeed } from '../engine/core.js';
import { BY, CAT, EL, ionShells } from '../engine/elements.js';
import { LESSON, STAGES } from '../engine/lessons.js';
import { toast } from './ui.js';

const MM = 72 / 25.4, A4W = 210 * MM, A4H = 297 * MM, MARGIN = 15 * MM;
const TOP = A4H - MARGIN, BOTTOM = MARGIN + 6, W = A4W - 2 * MARGIN;
const HELV_W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722,
  667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833,
  556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const HELV_B = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722,
  667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889,
  611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
const WIN = { '×': [0xD7, 584, 584], '–': [0x96, 556, 556], '—': [0x97, 1000, 1000], '‘': [0x91, 222, 278], '’': [0x92, 222, 278],
  '“': [0x93, 333, 500], '”': [0x94, 333, 500], '…': [0x85, 1000, 1000], '·': [0xB7, 278, 278], '°': [0xB0, 400, 400], 'é': [0xE9, 556, 556] };
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻', SUBS = '₀₁₂₃₄₅₆₇₈₉', PLAIN = '0123456789+-';
const n2 = v => String(Math.round(v * 100) / 100);
function charW(c, bold) {
  if (c === '−') return 584;
  const k = c.charCodeAt(0);
  if (k >= 32 && k <= 126) return (bold ? HELV_B : HELV_W)[k - 32];
  return WIN[c] ? WIN[c][bold ? 2 : 1] : 556;
}
/* a string as runs: [text, 'n' | 'sup' | 'sub'] */
function runs(s) {
  const out = [];
  for (const c of String(s)) {
    let kind = 'n', ch = c;
    if (SUPS.includes(c)) { kind = 'sup'; ch = PLAIN[SUPS.indexOf(c)]; if (ch === '-') ch = '−'; }
    else if (SUBS.includes(c)) { kind = 'sub'; ch = PLAIN[SUBS.indexOf(c)]; }
    if (out.length && out[out.length - 1][1] === kind) out[out.length - 1][0] += ch; else out.push([ch, kind]);
  }
  return out;
}
const scaleOf = k => (k === 'n' ? 1 : .62);
export function textW(s, size, bold) { let t = 0; runs(s).forEach(([r, k]) => { for (const c of r) t += charW(c, bold) * scaleOf(k); }); return t * size / 1000; }
function pdfStr(s) {
  let o = '';
  for (const c of String(s)) {
    const k = c.charCodeAt(0), ch = String.fromCharCode(k >= 32 && k <= 126 ? k : WIN[c] ? WIN[c][0] : 63);
    o += ch === '(' || ch === ')' || ch === '\\' ? '\\' + ch : ch;
  }
  return '(' + o + ')';
}
const line = (pg, x1, y1, x2, y2, w, grey) => pg.push(`${grey || 0} G ${n2(w || .6)} w 0 J [] 0 d ${n2(x1)} ${n2(y1)} m ${n2(x2)} ${n2(y2)} l S`);
const rect = (pg, x, y, w, h, lw, grey, fill) => pg.push(fill != null ? `${fill} g ${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)} re f ${grey || 0} G ${n2(lw)} w ${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)} re S` : `${grey || 0} G ${n2(lw)} w [] 0 d ${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)} re S`);
/* a circle as four Bézier curves; fill: grey level or null */
function circle(pg, cx, cy, r, lw, grey, fill) {
  const k = .5523 * r;
  const path = `${n2(cx + r)} ${n2(cy)} m ${n2(cx + r)} ${n2(cy + k)} ${n2(cx + k)} ${n2(cy + r)} ${n2(cx)} ${n2(cy + r)} c ${n2(cx - k)} ${n2(cy + r)} ${n2(cx - r)} ${n2(cy + k)} ${n2(cx - r)} ${n2(cy)} c ` +
    `${n2(cx - r)} ${n2(cy - k)} ${n2(cx - k)} ${n2(cy - r)} ${n2(cx)} ${n2(cy - r)} c ${n2(cx + k)} ${n2(cy - r)} ${n2(cx + r)} ${n2(cy - k)} ${n2(cx + r)} ${n2(cy)} c`;
  pg.push(fill != null ? `${fill} g ${grey || 0} G ${n2(lw)} w ${path} B` : `${grey || 0} G ${n2(lw)} w [] 0 d ${path} S`);
}
/* writes s at x (or ending at x, align 'right'; centred, align 'center'); returns its width */
function text(pg, s, x, y, size, o) {
  o = o || {};
  const font = o.bold ? '/F2' : '/F1', w = textW(s, size, o.bold), grey = o.grey || 0;
  if (o.align === 'right') x -= w; else if (o.align === 'center') x -= w / 2;
  let cx = x;
  runs(s).forEach(([r, k]) => {
    const sz = size * scaleOf(k), dy = k === 'sup' ? size * .38 : k === 'sub' ? -size * .18 : 0;
    let buf = '', bx = cx;
    const flush = () => { if (buf) pg.push(`BT ${font} ${n2(sz)} Tf ${grey} g ${n2(bx)} ${n2(y + dy)} Td ${pdfStr(buf)} Tj ET`); buf = ''; };
    for (const c of r) {
      const cw = charW(c, o.bold) * sz / 1000;
      if (c === '−') { flush(); line(pg, cx + .04 * sz, y + dy + .262 * sz, cx + .54 * sz, y + dy + .262 * sz, .07 * sz, grey); }
      else { if (!buf) bx = cx; buf += c; }
      cx += cw;
    }
    flush();
  });
  return w;
}
function wrap(s, width, size, bold) {
  const out = []; let cur = '';
  String(s).split(' ').forEach(word => { const t = cur ? cur + ' ' + word : word; if (cur && textW(t, size, bold) > width) { out.push(cur); cur = word; } else cur = t; });
  if (cur) out.push(cur);
  return out;
}
function pdfFile(pages, title, pw, ph) {
  pw = pw || A4W; ph = ph || A4H;
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Title ' + pdfStr(title) + ' /Creator (Elements) >>'], kids = [];
  pages.forEach(ops => {
    const body = ops.join('\n');
    kids.push((objs.length + 1) + ' 0 R');
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n2(pw)} ${n2(ph)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${objs.length + 2} 0 R >>`);
    objs.push('<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream');
  });
  objs[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>';
  let out = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
  const offs = objs.map((o, i) => { const at = out.length; out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return at; });
  const xref = out.length;
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}

/* ---------- pictures on paper ---------- */
function atomPDF(pg, cx, cy, shells, z, a) {
  const k = shells.length, out = 38, r0 = 11, step = k > 1 ? (out - r0) / (k - 1) : 0;
  circle(pg, cx, cy, 6.5, .5, .3, z ? .85 : .9);
  if (z) text(pg, z + 'p', cx, cy - 2, 5, { align: 'center', bold: true });
  shells.forEach((n, i) => {
    const r = k === 1 ? r0 + 6 : r0 + step * i;
    circle(pg, cx, cy, r, .5, .55);
    for (let j = 0; j < n; j++) { const ang = Math.PI / 2 - (j / n) * Math.PI * 2 - i * .45; circle(pg, cx + r * Math.cos(ang), cy + r * Math.sin(ang), n > 14 ? 1.1 : 1.6, .3, 0, 0); }
  });
}
function spotPDF(pg, x, y, zs) {
  const c = 8.2;
  EL.filter(e => e.y <= 7).forEach(e => {
    const on = zs.includes(e.z);
    rect(pg, x + (e.x - 1) * c, y - e.y * c, c - .8, c - .8, on ? .9 : .3, on ? 0 : .6, on ? .75 : 1);
  });
  return 18 * c;
}
function picPDF(pg, p, x, yTop) {
  if (!p) return 0;
  const e = p.z ? BY(p.z) : null;
  if (p.t === 'atom' || p.t === 'ion' || p.t === 'arr') {
    const sh = p.t === 'ion' ? ionShells(e, p.charge) : p.t === 'arr' ? p.sh : e.sh;
    atomPDF(pg, x + 40, yTop - 42, sh, e && e.z, e && e.A);
    return 86;
  }
  if (p.t === 'nuclide') {
    text(pg, String(p.a), x + 20, yTop - 16, 11, { align: 'right', bold: true });
    text(pg, String(e.z), x + 20, yTop - 36, 11, { align: 'right', bold: true });
    text(pg, e.s, x + 23, yTop - 34, 26, { bold: true });
    return 44;
  }
  if (p.t === 'tile') { rect(pg, x, yTop - 40, 40, 40, .6, .3, .95); text(pg, String(e.z), x + 3, yTop - 9, 7); text(pg, e.s, x + 20, yTop - 28, 16, { bold: true, align: 'center' }); return 44; }
  if (p.t === 'spot' || p.t === 'spots') { spotPDF(pg, x, yTop - 2, p.t === 'spot' ? [p.z] : p.zs); return 62; }
  return 0;
}

/* ---------- a lesson's sheet: 16 questions (stages 2 to 4) and an answer key ---------- */
export function buildLessonSheet(id, seed) {
  const l = LESSON[id];
  const qs = withSeed(seed, () => {
    const out = [];
    [[2, 4], [3, 6], [4, 6]].forEach(([stage, n]) => { for (let i = 0; i < n; i++) { let q; for (let k = 0; k < 12; k++) { q = l.make(stage); if (!out.some(o => o.prompt === q.prompt)) break; } out.push(q); } });
    return out;
  });
  const pages = [];
  let pg = [], y = TOP;
  const head = first => {
    text(pg, 'Elements · ' + l.name, MARGIN, y - 12, first ? 15 : 10, { bold: true });
    if (first) {
      text(pg, 'Name: ______________________   Class: ________   Date: __________', MARGIN, y - 32, 10, { grey: .25 });
      wrap(l.idea, W, 10).forEach((ln, i) => text(pg, ln, MARGIN, y - 50 - i * 13, 10, { grey: .25 }));
      y -= 64 + 13 * (wrap(l.idea, W, 10).length - 1);
    } else y -= 24;
    line(pg, MARGIN, y, A4W - MARGIN, y, .5, .7); y -= 14;
  };
  head(true);
  const rows = [];
  qs.forEach((q, i) => {
    const lines = wrap(q.prompt, W - 30 - (q.pic ? 100 : 0), 11);
    const optH = q.kind === 'choice' ? (q.choices.some(c => c.length > 22) ? Math.ceil(q.choices.length / 2) : 1) * 15 : 18;
    const picH = q.pic ? ({ atom: 86, ion: 86, arr: 86, nuclide: 44, tile: 44, spot: 62, spots: 62 }[q.pic.t] || 0) : 0;
    const h = Math.max(lines.length * 14 + optH + 10, picH + 8);
    if (y - h < BOTTOM) { pages.push(pg); pg = []; y = TOP; head(false); }
    const top = y;
    text(pg, (i + 1) + '.', MARGIN, y - 11, 11, { bold: true });
    lines.forEach((ln, k) => text(pg, ln, MARGIN + 22, y - 11 - k * 14, 11));
    let oy = y - 11 - lines.length * 14 - 4;
    if (q.kind === 'choice') {
      const two = q.choices.some(c => c.length > 22), colW = (W - 22 - (q.pic ? 100 : 0)) / (two ? 2 : q.choices.length);
      q.choices.forEach((c, k) => {
        const cx = MARGIN + 22 + (two ? (k % 2) * colW : k * colW), cy = oy - (two ? Math.floor(k / 2) * 15 : 0);
        circle(pg, cx + 4, cy + 3.5, 3.6, .6, .3);
        text(pg, c, cx + 12, cy, 10.5);
      });
    } else rect(pg, MARGIN + 22, oy - 6, 70, 18, .6, .45);
    if (q.pic) picPDF(pg, q.pic, A4W - MARGIN - 96, top);
    rows.push([pages.length, top, top - h]);
    y -= h + 6;
    line(pg, MARGIN, y + 3, A4W - MARGIN, y + 3, .3, .85);
  });
  pages.push(pg);
  /* the answer key, on its own page so it can be kept back */
  pg = []; y = TOP;
  text(pg, 'Answers · ' + l.name, MARGIN, y - 12, 13, { bold: true }); y -= 32;
  qs.forEach((q, i) => {
    const s = (i + 1) + '.  ' + q.answer + (q.why ? '   ' + q.why : '');
    wrap(s, W, 10).forEach(ln => { if (y < BOTTOM) { pages.push(pg); pg = []; y = TOP; } text(pg, ln, MARGIN, y, 10); y -= 13; });
    y -= 3;
  });
  pages.push(pg);
  pages.forEach((p, i) => text(p, `${i + 1} / ${pages.length} · seed ${seed}`, A4W - MARGIN, MARGIN - 4, 8, { align: 'right', grey: .45 }));
  return { bytes: pdfFile(pages, l.name), pages: pages.length, questions: qs, rows, name: l.name };
}

/* ---------- a blank periodic table to fill in (landscape) ---------- */
export function buildBlankTable(opts) {
  opts = opts || {};
  const pw = A4H, ph = A4W, pg = [], c = (pw - 2 * MARGIN) / 18.4, x0 = MARGIN + c * .4, y0 = ph - MARGIN - 52;
  text(pg, 'The periodic table: fill in the symbols', MARGIN, ph - MARGIN - 12, 14, { bold: true });
  text(pg, 'Name: ______________________   Date: __________', MARGIN, ph - MARGIN - 28, 9, { grey: .3 });
  EL.forEach(e => {
    const yy = e.y > 7 ? y0 - (e.y - .5) * c : y0 - e.y * c, xx = x0 + (e.x - 1) * c;
    const show = opts.symbols || (opts.first20 && e.z > 20);
    rect(pg, xx, yy, c - 1.5, c - 1.5, .5, .35, show ? .93 : 1);
    text(pg, String(e.z), xx + 2, yy + c - 8, 6, { grey: .35 });
    if (show) text(pg, e.s, xx + (c - 1.5) / 2, yy + c / 2 - 6, 10, { bold: true, align: 'center', grey: .35 });
  });
  for (let g = 1; g <= 18; g++) text(pg, String(g), x0 + (g - .5) * c, y0 + 4, 7, { align: 'center', grey: .4 });
  for (let p = 1; p <= 7; p++) text(pg, String(p), MARGIN, y0 - (p - .5) * c - 3, 7, { grey: .4 });
  text(pg, 'Lanthanides and actinides', x0, y0 - 8.1 * c - 3, 7, { grey: .4 });
  return { bytes: pdfFile([pg], 'Blank periodic table', pw, ph), pages: 1, name: opts.first20 ? 'Periodic table, first 20 to fill in' : 'Blank periodic table' };
}

function saveFile(file) {
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
    return navigator.share({ files: [file], title: file.name }).catch(e => { if (!e || e.name !== 'AbortError') throw e; });
  }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return Promise.resolve();
}
export function makeSheet(kind, id) {
  const seed = 1000 + Math.floor(Math.random() * 9000);
  const r = kind === 'lesson' ? buildLessonSheet(id, seed) : buildBlankTable({ first20: id === 'first20' });
  const file = new File([r.bytes], r.name + (kind === 'lesson' ? ' worksheet ' + seed : '') + '.pdf', { type: 'application/pdf' });
  saveFile(file).then(() => toast('Worksheet ready: ' + r.pages + (r.pages === 1 ? ' page.' : ' pages.'))).catch(e => toast('Could not save: ' + (e && e.message ? e.message : e)));
}
export { CAT, STAGES };
