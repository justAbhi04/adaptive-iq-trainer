// Memory area: items are shown for `ms` milliseconds (the `mem` markup), hidden, then asked about.
// Digit spans forwards and backwards, lit-grid positions and the order of a row of shapes.

import { R, pk, shuf, pickN, mk } from '../lib/random.js';
import { sv, svw, shp, one } from '../lib/svg.js';

const MSH = ['c', 's', 't', 'd', 'r', 'h'],
  MSN = { c: 'circle', s: 'square', t: 'triangle', d: 'diamond', r: 'star', h: 'hexagon' },
  ORDW = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
export function genMemory(L) {
  const t = pk(
    [
      [0, 2, 3],
      [0, 1, 2, 3],
      [0, 1, 2, 3],
    ][L - 1],
  );
  if (t === 0 || t === 1) {
    const back = t === 1,
      n = back ? (L === 3 ? 6 : 4) : L === 1 ? 5 : L === 2 ? 6 : 8,
      d = [];
    while (d.length < n) {
      const x = R(10);
      if (x !== d[d.length - 1]) d.push(x);
    }
    const sp = (a) => a.join(' '),
      tgt = back ? d.slice().reverse() : d,
      swap = (a, i) => {
        const b = a.slice();
        [b[i], b[i + 1]] = [b[i + 1], b[i]];
        return b;
      },
      chg = (a, i) => {
        const b = a.slice();
        b[i] = (b[i] + 1 + R(8)) % 10;
        return b;
      };
    const dis = [swap(tgt, R(n - 1)), chg(tgt, R(n)), swap(tgt, R(n - 1)), chg(tgt, R(n)), chg(tgt, R(n))];
    if (back) dis.unshift(d);
    return mk(
      'Memory',
      {
        p: back ? 'Which is the sequence you saw, written backwards?' : 'Which sequence did you see?',
        mem: `<p class="memd">${sp(d)}</p>`,
        ms: 1500 + n * 650,
        w: back ? `You saw ${sp(d)}, so backwards it is ${sp(tgt)}.` : `The sequence was ${sp(d)}.`,
        h: back
          ? 'Split the digits into chunks of two or three, then say each chunk backwards.'
          : 'Group the digits into chunks of two or three and repeat them in your head.',
      },
      sp(tgt),
      dis.map(sp),
      4,
    );
  }
  if (t === 2) {
    const g = L === 1 ? 3 : 4,
      k = L === 1 ? 3 : L === 2 ? 4 : 6,
      all = [...Array(g * g).keys()],
      on = pickN(all, k).sort((a, b) => a - b);
    const grid = (s) => {
      const z = 80 / g;
      let o = '';
      for (let i = 0; i < g * g; i++) {
        o += `<rect x="${(10 + (i % g) * z).toFixed(1)}" y="${(10 + Math.floor(i / g) * z).toFixed(1)}" width="${z.toFixed(1)}" height="${z.toFixed(1)}" fill="${s.includes(i) ? 'var(--accent)' : 'var(--card)'}" stroke="var(--ink)" stroke-width="2"/>`;
      }
      return o;
    };
    const move = (s) => {
      const off = all.filter((i) => !s.includes(i)),
        b = s.slice();
      b[R(b.length)] = pk(off);
      return b.sort((x, y) => x - y);
    };
    const mirror = (s) => s.map((i) => Math.floor(i / g) * g + (g - 1 - (i % g))).sort((x, y) => x - y);
    const dis = [mirror(on)];
    for (let i = 0; i < 12; i++) dis.push(i % 3 === 2 ? move(move(on)) : move(on));
    return mk(
      'Memory',
      {
        p: 'Which grid matches the one you saw?',
        mem: `<div class="memg">${sv(grid(on))}</div>`,
        ms: L === 1 ? 2500 : L === 2 ? 3000 : 3800,
        v: 1,
        w: `${k} squares were lit; the right grid matches every one of them.`,
        h: 'Look for a shape, line or corner that the lit squares make, and remember that.',
      },
      grid(on),
      dis.filter((s) => s.join() !== on.join()).map(grid),
      4,
    );
  }
  const n = L === 1 ? 4 : L === 2 ? 5 : 6,
    seq = pickN(MSH, n),
    row = `<div class="memr">${svw(seq.map((s, i) => `<g transform="translate(${i * 100},0)">${shp(s, 50, 50, 30, 'w')}</g>`).join(''), n * 100)}</div>`,
    list = seq.map((s) => MSN[s]).join(', '),
    hh = 'Name the shapes in order under your breath: circle, star, square…';
  if (R(2) === 0) {
    const pos = R(n);
    return mk(
      'Memory',
      { p: `Which shape was ${ORDW[pos]} in the row?`, mem: row, ms: 1500 + n * 700, v: 1, w: `The row was ${list}.`, h: hh },
      one(seq[pos], 'w'),
      shuf(MSH.filter((s) => s !== seq[pos])).map((s) => one(s, 'w')),
      4,
    );
  }
  const pos = R(n - 1);
  return mk(
    'Memory',
    {
      p: `Which shape came straight after the ${MSN[seq[pos]]}?`,
      mem: row,
      ms: 1500 + n * 700,
      v: 1,
      w: `The row was ${list}, so the ${MSN[seq[pos + 1]]} came after the ${MSN[seq[pos]]}.`,
      h: hh,
    },
    one(seq[pos + 1], 'w'),
    shuf(MSH.filter((s) => s !== seq[pos + 1] && s !== seq[pos])).map((s) => one(s, 'w')),
    4,
  );
}
