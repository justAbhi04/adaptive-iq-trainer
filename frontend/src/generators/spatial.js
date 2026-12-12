// Spatial area: turning and mirroring shapes, cube nets, filling a gap,
// paper folding with a hole punch, counting cubes and shape analogies.

import { R, pk, shuf, pickN, mk } from '../lib/random.js';
import { cells, poly, net, board } from '../lib/svg.js';
import { rot, mir, ckey, rkeys, fkey, has2, NETS, orient, rpoly, rchiral, badNet } from '../lib/shapes.js';

export function genFold(L) {
  const two = L === 3,
    vert = two || R(2) === 0,
    vd = pk(['L', 'R']),
    hd = pk(['T', 'B']),
    xs = vd === 'L' ? [2, 3] : [0, 1],
    ys = hd === 'T' ? [2, 3] : [0, 1];
  const px = two || vert ? pk(xs) : R(4),
    py = two || !vert ? pk(ys) : R(4);
  const ans = two
    ? [
        [px, py],
        [3 - px, py],
        [px, 3 - py],
        [3 - px, 3 - py],
      ]
    : vert
      ? [
          [px, py],
          [3 - px, py],
        ]
      : [
          [px, py],
          [px, 3 - py],
        ];
  const dis = two
    ? [
        [[px, py]],
        [
          [px, py],
          [3 - px, py],
        ],
        [
          [px, py],
          [px, 3 - py],
        ],
        [
          [px, py],
          [3 - px, py],
          [px, 3 - py],
        ],
        [
          [px, py],
          [3 - px, 3 - py],
        ],
      ]
    : vert
      ? [
          [[px, py]],
          [
            [px, py],
            [px, 3 - py],
          ],
          [
            [px, py],
            [3 - px, 3 - py],
          ],
          [
            [px, py],
            [3 - px, (py + 1) % 4],
          ],
        ]
      : [
          [[px, py]],
          [
            [px, py],
            [3 - px, py],
          ],
          [
            [px, py],
            [3 - px, 3 - py],
          ],
          [
            [px, py],
            [(px + 1) % 4, 3 - py],
          ],
        ];
  const sq = (ox, x0, x1, y0, y1) =>
    `<rect x="${ox + 14 + 18 * x0}" y="${14 + 18 * y0}" width="${18 * (x1 - x0 + 1)}" height="${18 * (y1 - y0 + 1)}" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>`;
  const ghost = (ox) =>
    `<rect x="${ox + 14}" y="14" width="72" height="72" fill="none" stroke="var(--rule)" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  const hole = (ox, x, y) => `<circle cx="${ox + 23 + 18 * x}" cy="${23 + 18 * y}" r="5" fill="var(--ink)"/>`;
  const vline = (ox, y0, y1) =>
    `<line x1="${ox + 50}" y1="${14 + 18 * y0}" x2="${ox + 50}" y2="${14 + 18 * (y1 + 1)}" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>`;
  const hline = (ox, x0, x1) =>
    `<line x1="${ox + 14 + 18 * x0}" y1="50" x2="${ox + 14 + 18 * (x1 + 1)}" y2="50" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>`;
  const harr = (ox, dir, y) => {
    const a = dir === 'L' ? ox + 30 : ox + 70,
      b = dir === 'L' ? ox + 66 : ox + 34,
      hd2 = dir === 'L' ? -1 : 1;
    return `<line x1="${a}" y1="${y}" x2="${b}" y2="${y}" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/><polygon points="${b + hd2 * -1},${y} ${b + hd2 * 8},${y - 6} ${b + hd2 * 8},${y + 6}" fill="var(--accent)"/>`;
  };
  const varr = (ox, dir, x) => {
    const a = dir === 'T' ? 30 : 70,
      b = dir === 'T' ? 66 : 34,
      hd2 = dir === 'T' ? -1 : 1;
    return `<line x1="${x}" y1="${a}" x2="${x}" y2="${b}" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/><polygon points="${x},${b + hd2 * -1} ${x - 6},${b + hd2 * 8} ${x + 6},${b + hd2 * 8}" fill="var(--accent)"/>`;
  };
  let fig;
  if (two)
    fig =
      sq(0, 0, 3, 0, 3) +
      vline(0, 0, 3) +
      harr(0, vd, 50) +
      ghost(100) +
      sq(100, xs[0], xs[1], 0, 3) +
      hline(100, xs[0], xs[1]) +
      varr(100, hd, 100 + 14 + 18 * xs[0] + 18) +
      ghost(200) +
      sq(200, xs[0], xs[1], ys[0], ys[1]) +
      hole(200, px, py);
  else if (vert) fig = sq(0, 0, 3, 0, 3) + vline(0, 0, 3) + harr(0, vd, 50) + ghost(100) + sq(100, xs[0], xs[1], 0, 3) + hole(100, px, py);
  else fig = sq(0, 0, 3, 0, 3) + hline(0, 0, 3) + varr(0, hd, 50) + ghost(100) + sq(100, 0, 3, ys[0], ys[1]) + hole(100, px, py);
  const paper = (hs) => sq(0, 0, 3, 0, 3) + hs.map(([x, y]) => hole(0, x, y)).join('');
  return mk(
    'Spatial',
    {
      p: two
        ? 'The paper is folded twice, then a hole is punched through every layer. What does it look like unfolded?'
        : 'The paper is folded in half, then a hole is punched through both layers. What does it look like unfolded?',
      v: 1,
      ref: fig,
      vb: two ? 300 : 200,
      w: two
        ? 'Unfolding copies the hole across each fold line like a mirror: across the second fold, then across the first, giving four holes.'
        : 'Unfolding copies the hole across the fold line like a mirror, so there are two holes, one on each side of the fold.',
      h: 'Each fold works like a mirror. Unfold one step at a time and copy the hole across each fold line.',
    },
    paper(ans),
    dis.map(paper),
    4,
  );
}

export function cubes(h) {
  const n = h.length,
    s = 10,
    a = s * 0.866,
    b = s * 0.5,
    P = (x, y, z) => [(x - y) * a, (x + y) * b - z * s],
    list = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < h[x][y]; z++) list.push([x, y, z]);
  list.sort((p, q) => p[0] + p[1] - (q[0] + q[1]) || p[2] - q[2] || p[0] - q[0]);
  const pts = list.flatMap(([x, y, z]) => [
    P(x, y + 1, z),
    P(x + 1, y, z),
    P(x + 1, y + 1, z),
    P(x, y, z + 1),
    P(x + 1, y, z + 1),
    P(x, y + 1, z + 1),
  ]);
  const X = pts.map((p) => p[0]),
    Y = pts.map((p) => p[1]),
    mnx = Math.min(...X),
    mxx = Math.max(...X),
    mny = Math.min(...Y),
    mxy = Math.max(...Y);
  const sc = Math.min(84 / (mxx - mnx), 84 / (mxy - mny)),
    ox = 50 - ((mnx + mxx) / 2) * sc,
    oy = 50 - ((mny + mxy) / 2) * sc,
    T = (q) => {
      const [u, v] = P(...q);
      return `${(ox + u * sc).toFixed(1)},${(oy + v * sc).toFixed(1)}`;
    };
  const face = (c, f) =>
    `<polygon points="${c.map(T).join(' ')}" fill="${f}" stroke="var(--ink)" stroke-width="1.3" stroke-linejoin="round"/>`;
  return list
    .map(
      ([x, y, z]) =>
        face(
          [
            [x, y, z + 1],
            [x + 1, y, z + 1],
            [x + 1, y + 1, z + 1],
            [x, y + 1, z + 1],
          ],
          'var(--card)',
        ) +
        face(
          [
            [x + 1, y, z],
            [x + 1, y + 1, z],
            [x + 1, y + 1, z + 1],
            [x + 1, y, z + 1],
          ],
          'var(--mid)',
        ) +
        face(
          [
            [x, y + 1, z],
            [x + 1, y + 1, z],
            [x + 1, y + 1, z + 1],
            [x, y + 1, z + 1],
          ],
          'var(--rule)',
        ),
    )
    .join('');
}

export function genCubes(L) {
  const n = L === 1 ? 2 : 3,
    mh = L === 1 ? 2 : 3;
  for (let k = 0; k < 300; k++) {
    const h = [...Array(n)].map(() => Array(n).fill(0));
    for (let x = 0; x < n; x++)
      for (let y = 0; y < n; y++) {
        if (!x && !y) {
          h[0][0] = mh;
          continue;
        }
        const lim = Math.min(x ? h[x - 1][y] : mh, y ? h[x][y - 1] : mh);
        h[x][y] = R(lim + 1);
      }
    const tot = h.flat().reduce((p, q) => p + q, 0);
    if ((L === 1 && (tot < 4 || tot > 7)) || (L === 2 && (tot < 7 || tot > 12)) || (L === 3 && (tot < 12 || tot > 20))) continue;
    return mk(
      'Spatial',
      {
        p: 'How many cubes are in this stack? Every cube sits on the floor or on another cube.',
        ref: cubes(h),
        w: `Count column by column, including the hidden cubes that hold up the taller ones: ${h
          .flat()
          .filter((v) => v)
          .join(' + ')} = ${tot}.`,
        h: 'Count one column at a time. A tall column must be filled all the way to the floor, even where you can’t see it.',
      },
      tot,
      [tot - 1, tot + 1, tot - 2, tot + 2, tot + 3],
      4,
    );
  }
  return genCubes(1);
}

export function genAna(L) {
  const A = rchiral();
  let C = rchiral();
  for (let i = 0; i < 20 && fkey(C) === fkey(A); i++) C = rchiral();
  const iv = (f) => (f === 'k' ? 'w' : 'k'),
    TR = {
      id: (x) => x,
      r1: (x) => ({ c: rot(x.c, 1), f: x.f }),
      r2: (x) => ({ c: rot(x.c, 2), f: x.f }),
      r3: (x) => ({ c: rot(x.c, 3), f: x.f }),
      mir: (x) => ({ c: mir(x.c), f: x.f }),
      inv: (x) => ({ c: x.c, f: iv(x.f) }),
      r1inv: (x) => ({ c: rot(x.c, 1), f: iv(x.f) }),
      mirinv: (x) => ({ c: mir(x.c), f: iv(x.f) }),
    };
  const TW = {
    r1: 'is turned a quarter turn clockwise',
    r2: 'is turned upside down (half a turn)',
    r3: 'is turned a quarter turn counterclockwise',
    mir: 'is flipped left to right',
    inv: 'has its colours swapped',
    r1inv: 'is turned a quarter turn clockwise and has its colours swapped',
    mirinv: 'is flipped left to right and has its colours swapped',
  };
  const T = pk(L === 1 ? ['inv', 'r2'] : L === 2 ? ['r1', 'mir', 'r3'] : ['r1inv', 'mirinv']);
  const fig = (x) => cells(x.c, x.f === 'k' ? 'var(--ink)' : 'var(--card)', x.f === 'k' ? 'var(--card)' : 'var(--ink)', 68);
  const a = { c: A, f: pk(['k', 'w']) },
    c = { c: C, f: pk(['k', 'w']) },
    b = TR[T](a),
    an = TR[T](c),
    key = (x) => ckey(x.c) + x.f;
  const ar = (x) =>
    `<line x1="${x}" y1="50" x2="${x + 20}" y2="50" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/><polygon points="${x + 27},50 ${x + 19},44 ${x + 19},56" fill="var(--accent)"/>`;
  const g = (x, inner) => `<g transform="translate(${x},0)">${inner}</g>`;
  const ref =
    g(0, fig(a)) +
    ar(100) +
    g(130, fig(b)) +
    `<line x1="248" y1="18" x2="248" y2="82" stroke="var(--rule)" stroke-width="2"/>` +
    g(266, fig(c)) +
    ar(366) +
    `<rect x="408" y="12" width="76" height="76" rx="6" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4"/><text x="446" y="62" text-anchor="middle" font-size="36" font-weight="800" fill="var(--accent)">?</text>`;
  const others = shuf(Object.keys(TR).filter((k) => k !== T))
    .map((k) => TR[k](c))
    .filter((x) => key(x) !== key(an));
  return mk(
    'Spatial',
    {
      p: 'The first pair shows a change. Which option completes the second pair in the same way?',
      v: 1,
      ref,
      vb: 490,
      w: `The second figure ${TW[T]} compared with the first, so the answer is the third figure changed the same way.`,
      h: 'Work out exactly what changed between the first two figures: a turn, a flip, a colour swap, or more than one. Then do the same to the third.',
    },
    fig(an),
    others.map(fig),
    4,
  );
}

export function genSpatial(L) {
  const t = pk(
    [
      [1, 5, 6, 7],
      [0, 2, 5, 6, 7],
      [3, 4, 5, 6, 7],
    ][L - 1],
  );
  if (t === 5) return genFold(L);
  if (t === 6) return genCubes(L);
  if (t === 7) return genAna(L);
  if (t === 0) {
    const ref = rot(rchiral(), R(4));
    return mk(
      'Spatial',
      {
        p: 'Which option is this shape turned, without flipping it over?',
        v: 1,
        ref: poly(ref),
        w: 'Only the correct option can be reached by turning the shape. The other three are mirror images, which need it flipped over.',
        h: 'Pick one distinctive arm of the shape and see where it ends up in each option. A mirror image puts it on the wrong side.',
      },
      poly(rot(ref, 1 + R(3))),
      pickN([0, 1, 2, 3], 3).map((k) => poly(rot(mir(ref), k))),
      4,
    );
  }
  if (t === 1) {
    const b = rchiral(),
      ks = pickN([0, 1, 2, 3], 3);
    return mk(
      'Spatial',
      {
        p: 'Three of these are the same shape turned to different angles. Which one is a mirror image?',
        v: 1,
        w: 'The other three are the same piece turned on the page. The odd one can only be made by flipping it over, so its stubs sit on the opposite side.',
        h: 'Trace around each shape clockwise from its longest arm. Do the stubs come up in the same order every time?',
      },
      poly(rot(mir(b), R(4))),
      ks.map((k) => poly(rot(b, k))),
      4,
    );
  }
  if (t === 2) {
    const good = pickN(NETS, 3).map((c) => net(orient(c))),
      bad = badNet();
    return mk(
      'Spatial',
      {
        p: 'Which of these flat patterns cannot be folded into a cube?',
        v: 1,
        w: has2(bad)
          ? 'It contains a 2 × 2 block. Four squares meeting at one corner can’t fold around a cube.'
          : 'Fold it up and two squares land on the same face of the cube, leaving another face open. The other three each close into a cube.',
        h: 'Look first for a 2 × 2 block or five squares in a row; neither can fold. Then imagine folding the rest around one central square.',
      },
      net(orient(bad)),
      good,
      4,
    );
  }
  if (t === 3) {
    const good = net(orient(pk(NETS))),
      bads = [],
      ks = new Set();
    for (let i = 0; i < 60 && bads.length < 3; i++) {
      const c = badNet(),
        k = fkey(c);
      if (!ks.has(k)) {
        ks.add(k);
        bads.push(net(orient(c)));
      }
    }
    return mk(
      'Spatial',
      {
        p: 'Which of these flat patterns can be folded into a cube?',
        v: 1,
        w: 'Only this one closes into a cube. Each of the others either has a 2 × 2 block or makes two squares overlap on the same face.',
        h: 'Rule out any pattern with a 2 × 2 block first. In a real net, two squares with one square between them in a straight line become opposite faces.',
      },
      good,
      bads,
      4,
    );
  }
  for (let k = 0; k < 200; k++) {
    const s = [[R(4), R(4)]];
    while (s.length < 5) {
      const [x, y] = s[R(s.length)],
        d = pk([
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]),
        p = [x + d[0], y + d[1]];
      if (p[0] < 0 || p[1] < 0 || p[0] > 3 || p[1] > 3 || s.some((q) => q[0] === p[0] && q[1] === p[1])) continue;
      s.push(p);
    }
    const hk = rkeys(s),
      dis = [],
      seen = new Set(hk);
    const m = mir(s);
    if (!hk.includes(ckey(m))) {
      dis.push(rot(m, R(4)));
      rkeys(m).forEach((x) => seen.add(x));
    }
    for (let j = 0; j < 200 && dis.length < 3; j++) {
      const c = rpoly(5, 4),
        ks = rkeys(c);
      if (ks.some((x) => seen.has(x))) continue;
      ks.forEach((x) => seen.add(x));
      dis.push(rot(c, R(4)));
    }
    if (dis.length < 3) continue;
    return mk(
      'Spatial',
      {
        p: 'Which piece fills the gap exactly? Pieces can be turned but not flipped over.',
        v: 1,
        ref: board(s),
        w: 'Turned the right way, the correct piece matches the gap square for square. The others have a different shape, or would only fit if flipped over.',
        h: 'Count the squares in the gap and find its longest straight run. Look for a piece with the same.',
      },
      poly(rot(s, 1 + R(3))),
      dis.map(poly),
      4,
    );
  }
  return genFold(1);
}
