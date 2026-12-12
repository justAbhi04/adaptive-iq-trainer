// SVG drawing helpers for puzzle figures. Every figure is drawn in a 100 x 100 box
// (wider boxes use svw) and coloured through CSS custom properties, so the same
// markup works in light and dark themes.

import { norm } from './shapes.js';

export const FILL = { k: 'var(--ink)', g: 'var(--mid)', w: 'var(--card)' };

export const sv = (i) => `<svg viewBox="0 0 100 100" aria-hidden="true">${i}</svg>`;

export const svw = (i, w) => `<svg viewBox="0 0 ${w} 100" aria-hidden="true">${i}</svg>`;

export function shp(t, x, y, r, f) {
  const st = `fill="${FILL[f]}" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"`;
  const pg = (pts) => `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" ${st}/>`;
  if (t === 'c') return `<circle cx="${x}" cy="${y}" r="${r}" ${st}/>`;
  if (t === 's') return `<rect x="${x - r * 0.88}" y="${y - r * 0.88}" width="${r * 1.76}" height="${r * 1.76}" ${st}/>`;
  if (t === 't')
    return pg([
      [x, y - r],
      [x + r * 0.95, y + r * 0.75],
      [x - r * 0.95, y + r * 0.75],
    ]);
  if (t === 'r')
    return pg(
      [...Array(10)].map((_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          q = i % 2 ? r * 0.45 : r;
        return [x + q * Math.cos(a), y + q * Math.sin(a)];
      }),
    );
  if (t === 'h')
    return pg(
      [...Array(6)].map((_, i) => {
        const a = (i * Math.PI) / 3;
        return [x + r * Math.cos(a), y + r * Math.sin(a)];
      }),
    );
  return pg([
    [x, y - r],
    [x + r, y],
    [x, y + r],
    [x - r, y],
  ]);
}

export const POS = { 1: [50], 2: [32, 68], 3: [20, 50, 80], 4: [14, 38, 62, 86] };

export const cnt = (t, n) => POS[n].map((x) => shp(t, x, 50, 9.5, 'w')).join('');

export const one = (t, f, r = 26) => shp(t, 50, 50, r, f);

export const arr = (d) =>
  `<g transform="rotate(${d} 50 50)"><line x1="50" y1="82" x2="50" y2="30" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/><polygon points="50,14 36,35 64,35" fill="var(--ink)"/></g>`;

export const pie = (s) => {
  const pt = (a) => `${(50 + 30 * Math.cos(a)).toFixed(2)},${(50 + 30 * Math.sin(a)).toFixed(2)}`;
  return (
    s
      .map((i) => {
        const a0 = ((i - 1) * Math.PI) / 2,
          a1 = (i * Math.PI) / 2;
        return `<path d="M50,50 L${pt(a0)} A30,30 0 0 1 ${pt(a1)} Z" fill="var(--ink)"/>`;
      })
      .join('') +
    `<circle cx="50" cy="50" r="30" fill="none" stroke="var(--ink)" stroke-width="3"/><path d="M50,20V80M20,50H80" stroke="var(--ink)" stroke-width="2"/>`
  );
};

export const DP = (i) => [28 + 22 * (i % 3), 28 + 22 * Math.floor(i / 3)];

export const dg = (s) =>
  [...Array(9)]
    .map((_, i) => {
      const [x, y] = DP(i);
      return s.includes(i)
        ? `<circle cx="${x}" cy="${y}" r="8" fill="var(--ink)"/>`
        : `<circle cx="${x}" cy="${y}" r="3" fill="var(--mid)"/>`;
    })
    .join('');

export const g9 = (b, w) =>
  [...Array(9)]
    .map((_, i) => {
      const x = 20 + 20 * (i % 3),
        y = 20 + 20 * Math.floor(i / 3);
      return (
        `<rect x="${x}" y="${y}" width="20" height="20" fill="${i === b ? 'var(--ink)' : 'var(--card)'}" stroke="var(--ink)" stroke-width="2"/>` +
        (i === w ? `<circle cx="${x + 10}" cy="${y + 10}" r="5.5" fill="var(--card)" stroke="var(--ink)" stroke-width="2.5"/>` : '')
      );
    })
    .join('');

export const reg = (n, k) => {
  const r = 34,
    cy = n === 3 ? 56 : 50,
    a0 = -Math.PI / 2;
  const pts = [...Array(n)]
    .map((_, i) => {
      const a = a0 + (i * 2 * Math.PI) / n;
      return `${(50 + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    })
    .join(' ');
  const rr = n === 3 ? 8 : 11;
  const d = [...Array(k)]
    .map((_, i) => {
      const a = a0 + (i * 2 * Math.PI) / k;
      return `<circle cx="${(50 + rr * Math.cos(a)).toFixed(1)}" cy="${(cy + rr * Math.sin(a)).toFixed(1)}" r="3.4" fill="var(--ink)"/>`;
    })
    .join('');
  return `<polygon points="${pts}" fill="var(--card)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>${d}`;
};

export const cells = (c, fill, stroke, pad) => {
  c = norm(c);
  const w = Math.max(...c.map((p) => p[0])) + 1,
    h = Math.max(...c.map((p) => p[1])) + 1,
    s = Math.min(pad / w, pad / h),
    ox = 50 - (w * s) / 2,
    oy = 50 - (h * s) / 2;
  return c
    .map(
      ([x, y]) =>
        `<rect x="${(ox + x * s).toFixed(1)}" y="${(oy + y * s).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>`,
    )
    .join('');
};

export const poly = (c) => cells(c, 'var(--ink)', 'var(--card)', 76);

export const net = (c) => cells(c, 'var(--tint)', 'var(--ink)', 82);

export const board = (h) => {
  let o = '';
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const e = h.some((p) => p[0] === x && p[1] === y);
      o += `<rect x="${14 + x * 18}" y="${14 + y * 18}" width="18" height="18" fill="${e ? 'var(--tint)' : 'var(--ink)'}" stroke="${e ? 'var(--accent)' : 'var(--card)'}" stroke-width="${e ? 1.5 : 2.5}"${e ? ' stroke-dasharray="3 2"' : ''}/>`;
    }
  return o;
};
