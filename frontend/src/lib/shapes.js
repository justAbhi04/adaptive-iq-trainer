// Polyomino geometry: normalising, turning and flipping shapes made of unit squares,
// comparing them, and checking whether six squares fold into a cube.
// Coordinates are [x, y] with y pointing down, as on screen, so rot(c, 1) is a
// quarter turn clockwise.

import { R, pk } from './random.js';

export const norm = (c) => {
  const mx = Math.min(...c.map((p) => p[0])),
    my = Math.min(...c.map((p) => p[1]));
  return c.map(([x, y]) => [x - mx, y - my]);
};

export const rot = (c, n) => {
  for (let i = 0; i < n; i++) c = c.map(([x, y]) => [-y, x]);
  return norm(c);
};

export const mir = (c) => norm(c.map(([x, y]) => [-x, y]));

export const ckey = (c) =>
  norm(c)
    .map((p) => p.join(','))
    .sort()
    .join(';');

export const rkeys = (c) => [0, 1, 2, 3].map((k) => ckey(rot(c, k)));

export const fkey = (c) =>
  rkeys(c)
    .concat(rkeys(mir(c)))
    .sort()[0];

export const has2 = (c) => {
  const h = (x, y) => c.some((p) => p[0] === x && p[1] === y);
  return c.some(([x, y]) => h(x + 1, y) && h(x, y + 1) && h(x + 1, y + 1));
};

export function isNet(c) {
  c = norm(c);
  if (c.length !== 6 || has2(c)) return false;
  const h = (x, y) => c.some((p) => p[0] === x && p[1] === y),
    seen = new Set([c[0].join(',')]),
    downs = new Set([0]),
    st = [[c[0][0], c[0][1], { d: 0, u: 1, n: 2, s: 3, e: 4, w: 5 }]];
  const mv = [
    [1, 0, (o) => ({ d: o.e, e: o.u, u: o.w, w: o.d, n: o.n, s: o.s })],
    [-1, 0, (o) => ({ d: o.w, w: o.u, u: o.e, e: o.d, n: o.n, s: o.s })],
    [0, -1, (o) => ({ d: o.n, n: o.u, u: o.s, s: o.d, e: o.e, w: o.w })],
    [0, 1, (o) => ({ d: o.s, s: o.u, u: o.n, n: o.d, e: o.e, w: o.w })],
  ];
  while (st.length) {
    const [x, y, o] = st.pop();
    for (const [dx, dy, f] of mv) {
      const nx = x + dx,
        ny = y + dy,
        k = nx + ',' + ny;
      if (!h(nx, ny) || seen.has(k)) continue;
      seen.add(k);
      const no = f(o);
      downs.add(no.d);
      st.push([nx, ny, no]);
    }
  }
  return downs.size === 6;
}

export const NETS = [
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [0, 2],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [1, 2],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [2, 2],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [3, 2],
  ],
  [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [1, 2],
  ],
  [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [2, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [3, 1],
    [1, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [3, 1],
    [2, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [3, 1],
    [3, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [2, 2],
    [3, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
    [3, 1],
    [4, 1],
  ],
];

export const orient = (c) => {
  c = R(2) ? mir(c) : c;
  return rot(c, R(4));
};

export function rpoly(n, max) {
  for (let i = 0; i < 400; i++) {
    const c = [[0, 0]];
    while (c.length < n) {
      const [x, y] = c[R(c.length)],
        d = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ][R(4)],
        p = [x + d[0], y + d[1]];
      if (!c.some((q) => q[0] === p[0] && q[1] === p[1])) c.push(p);
    }
    const z = norm(c),
      w = Math.max(...z.map((p) => p[0])) + 1,
      h = Math.max(...z.map((p) => p[1])) + 1;
    if (Math.max(w, h) <= max) return z;
  }
  return norm(
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [0, 2],
    ].slice(0, n),
  );
}

export function rchiral() {
  for (let i = 0; i < 300; i++) {
    const c = rpoly(5 + R(2), 4);
    if (new Set(rkeys(c).concat(rkeys(mir(c)))).size === 8) return c;
  }
  return [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ];
}

export function badNet() {
  for (let i = 0; i < 400; i++) {
    const c = rpoly(6, 5);
    if (!isNet(c)) return c;
  }
  return [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ];
}
