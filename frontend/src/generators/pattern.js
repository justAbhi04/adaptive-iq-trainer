// Pattern area: 3 x 3 matrix puzzles and an odd-one-out figure.
// Level 1: counts, shaded quarters, sides vs dots. Level 2: Latin squares, turning
// arrows, combined dots. Level 3: shared or cancelling dots and two moving markers.

import { R, pk, shuf, pickN, mk } from '../lib/random.js';
import { cnt, one, arr, pie, dg, g9, reg } from '../lib/svg.js';

export function genPattern(L) {
  let t = pk(
    [
      [0, 4, 6],
      [1, 2, 3],
      [3, 5],
    ][L - 1],
  );
  const sh = shuf(['c', 's', 't', 'd']),
    G = 'Which option completes the grid?';
  if (t === 0) {
    const b = R(2) + 1,
      s3 = sh.slice(0, 3),
      g = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.push(cnt(s3[r], b + c));
    const ans = g.pop();
    return mk(
      'Pattern',
      {
        p: G,
        v: 1,
        g,
        w: 'Each row keeps one shape and adds one more from left to right.',
        h: 'Count the shapes in each box of a row. What changes from left to right, and what stays the same?',
      },
      ans,
      [cnt(s3[2], b + 1), cnt(s3[2], b === 1 ? 4 : 1), cnt(s3[0], b + 2), cnt(s3[1], b + 2), cnt(sh[3], b + 2)],
      6,
    );
  }
  if (t === 1) {
    const s3 = sh.slice(0, 3),
      f = shuf(['w', 'g', 'k']),
      cell = (r, c) => [s3[(r + c) % 3], f[(2 * r + c) % 3]],
      g = [];
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) {
        const [a, b] = cell(r, c);
        g.push(one(a, b));
      }
    g.pop();
    const [as, af] = cell(2, 2),
      of = f.filter((x) => x !== af),
      os = s3.filter((x) => x !== as);
    return mk(
      'Pattern',
      {
        p: G,
        v: 1,
        g,
        w: 'Every row and every column has each shape once and each fill once. Work out which shape and which fill the bottom row is still missing.',
        h: 'Look at what the bottom row already has. Every row needs one of each shape and one of each fill.',
      },
      one(as, af),
      [one(as, of[0]), one(as, of[1]), one(os[0], af), one(os[1], af), one(sh[3], af)],
      6,
    );
  }
  if (t === 2) {
    const a0 = 45 * R(8),
      st = [45, 90][R(2)],
      rs = [90, 135, 180][R(3)],
      ang = (r, c) => (a0 + st * c + rs * r) % 360,
      g = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.push(arr(ang(r, c)));
    g.pop();
    const an = ang(2, 2);
    return mk(
      'Pattern',
      {
        p: G,
        v: 1,
        g,
        w: `The arrow turns ${st}° clockwise with each step to the right, and each row starts ${rs}° further round.`,
        h: 'Follow the arrow along the top row. How far does it turn each step? Then compare where each row starts.',
      },
      arr(an),
      shuf([0, 45, 90, 135, 180, 225, 270, 315].filter((x) => x !== an))
        .slice(0, 5)
        .map(arr),
      6,
    );
  }
  if (t === 3) {
    const RU = {
      and: (a, b) => a.filter((x) => b.includes(x)),
      or: (a, b) => [...new Set(a.concat(b))].sort((x, y) => x - y),
      xor: (a, b) =>
        a
          .filter((x) => !b.includes(x))
          .concat(b.filter((x) => !a.includes(x)))
          .sort((x, y) => x - y),
    };
    const RW = {
      and: 'The third box keeps only the dots that appear in both of the first two.',
      or: 'The third box combines every dot from the first two.',
      xor: 'The third box keeps the dots that appear in only one of the first two; dots in both cancel out.',
    };
    const names = ['and', 'or', 'xor'],
      rule = L === 2 ? 'or' : pk(['and', 'xor']),
      sub = () => pickN([0, 1, 2, 3, 4, 5, 6, 7, 8], 3 + R(3)).sort((x, y) => x - y),
      key = (s) => s.join(',');
    for (let k = 0; k < 300; k++) {
      const rows = [0, 1, 2].map(() => {
        const A = sub(),
          B = sub();
        return [A, B, RU[rule](A, B)];
      });
      if (rows.some((r) => !r[2].length || r[2].length === 9)) continue;
      if (!names.filter((n) => n !== rule).every((n) => rows.slice(0, 2).some(([A, B, C]) => key(RU[n](A, B)) !== key(C)))) continue;
      const [A3, B3, C3] = rows[2],
        dis = names
          .filter((n) => n !== rule)
          .map((n) => RU[n](A3, B3))
          .filter((s) => s.length);
      for (let j = 0; j < 20; j++) {
        const v = C3.slice(),
          x = R(9),
          i = v.indexOf(x);
        if (i >= 0) v.splice(i, 1);
        else v.push(x);
        v.sort((p, q) => p - q);
        if (v.length) dis.push(v);
      }
      const g = [];
      rows.forEach(([A, B, C]) => g.push(dg(A), dg(B), dg(C)));
      g.pop();
      return mk(
        'Pattern',
        {
          p: G,
          v: 1,
          g,
          w: RW[rule],
          h: 'Compare the third box in a row with the first two. Is it every dot, only the shared dots, or only the dots that aren’t shared?',
        },
        dg(C3),
        dis.map(dg),
        6,
      );
    }
    t = L === 3 ? 5 : 4;
  }
  if (t === 4) {
    const inc = R(2) === 0,
      q0 = R(4),
      set = (n) => [...Array(n)].map((_, i) => (q0 + i) % 4),
      g = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.push(pie(set(inc ? r + c : 4 - r - c)));
    const ans = g.pop();
    const dis = inc
      ? [pie(set(3)), pie(set(2)), pie([q0, (q0 + 2) % 4]), pie(set(0)), pie([(q0 + 1) % 4, (q0 + 2) % 4, (q0 + 3) % 4])]
      : [pie(set(1)), pie(set(2)), pie(set(4)), pie([(q0 + 2) % 4]), pie([q0, (q0 + 2) % 4])];
    return mk(
      'Pattern',
      {
        p: G,
        v: 1,
        g,
        w: inc
          ? 'Each step to the right, and each new row, shades one more quarter, going clockwise. The last circle is fully shaded.'
          : 'Each step to the right, and each new row, clears one more quarter. The last circle is empty.',
        h: 'Count the shaded quarters in each circle as you move right, then down.',
      },
      ans,
      dis,
      6,
    );
  }
  if (t === 5) {
    for (let k = 0; k < 80; k++) {
      const b0 = R(9),
        sb = 1 + R(2),
        w0 = R(9),
        sw = pk([-1, 3]),
        B = (i) => (((b0 + sb * i) % 9) + 9) % 9,
        W = (i) => (((w0 + sw * i) % 9) + 9) % 9;
      if ([...Array(9)].some((_, i) => B(i) === W(i))) continue;
      const g = [...Array(8)].map((_, i) => g9(B(i), W(i))),
        ab = B(8),
        aw = W(8);
      const cand = [
        [ab, (aw + 1) % 9],
        [(ab + 1) % 9, aw],
        [(ab + 8) % 9, aw],
        [aw, ab],
        [ab, (aw + 8) % 9],
        [(ab + 2) % 9, (aw + 3) % 9],
        [B(7), W(7)],
        [(ab + 4) % 9, (aw + 4) % 9],
      ].filter(([x, y]) => x !== y && !(x === ab && y === aw));
      return mk(
        'Pattern',
        {
          p: G,
          v: 1,
          g,
          w: `Count the nine small squares like reading a page. At every step the black square moves ${sb === 1 ? 'one square' : 'two squares'} forward, wrapping from the last square to the first, and the circle moves ${sw < 0 ? 'one square back' : 'down one row, wrapping from the bottom row to the top'}. Follow them from box to box, carrying on from one row of the grid to the next.`,
          h: 'Number the nine small squares 1 to 9 like reading a page. Write down where the black square is in each box, then do the same for the circle.',
        },
        g9(ab, aw),
        cand.map(([x, y]) => g9(x, y)),
        6,
      );
    }
  }
  const NM = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon' };
  for (let k = 0; k < 50; k++) {
    const ns = shuf([3, 4, 5, 6, 7]),
      odd = ns[0],
      kk = odd + pk([-1, 1]),
      dots = ns.map((n) => (n === odd ? kk : n)),
      ev = dots.filter((d) => d % 2 === 0).length;
    if (ev < 2 || dots.length - ev < 2) continue;
    return mk(
      'Pattern',
      {
        p: 'Which figure is the odd one out?',
        v: 1,
        w: `In every figure but one, the number of dots matches the number of sides. The ${NM[odd]} has ${odd} sides but ${kk} dots.`,
        h: 'For each figure, count its sides and count its dots.',
      },
      reg(odd, kk),
      ns.slice(1).map((n) => reg(n, n)),
      5,
    );
  }
  return genPattern(1);
}
