import { describe, it, expect } from 'vitest';
import { isNet, NETS, norm, rot, mir, ckey, fkey, rkeys } from '../src/lib/shapes.js';

// Enumerate every free hexomino (35 of them) by growing shapes one square at a time.
function freeHexominoes() {
  let cur = new Set([ckey([[0, 0]])]);
  for (let n = 2; n <= 6; n++) {
    const next = new Set();
    for (const k of cur) {
      const c = k.split(';').map((s) => s.split(',').map(Number));
      for (const [x, y] of c)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const p = [x + dx, y + dy];
          if (!c.some((q) => q[0] === p[0] && q[1] === p[1])) next.add(ckey(c.concat([p])));
        }
    }
    cur = next;
  }
  const free = new Map();
  for (const k of cur) {
    const c = k.split(';').map((s) => s.split(',').map(Number));
    free.set(fkey(c), c);
  }
  return [...free.values()];
}

describe('cube nets', () => {
  it('finds exactly the 11 nets among the 35 hexominoes', () => {
    const all = freeHexominoes();
    expect(all.length).toBe(35);
    expect(all.filter(isNet).length).toBe(11);
  });

  it('accepts every listed net in every orientation', () => {
    for (const n of NETS)
      for (let k = 0; k < 4; k++) {
        expect(isNet(rot(n, k))).toBe(true);
        expect(isNet(rot(mir(n), k))).toBe(true);
      }
  });

  it('rejects a 2 x 3 rectangle and a row of six', () => {
    expect(
      isNet([
        [0, 0],
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [2, 1],
      ]),
    ).toBe(false);
    expect(
      isNet([
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
        [4, 0],
        [5, 0],
      ]),
    ).toBe(false);
  });
});

describe('shape transforms', () => {
  const F = [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ];
  it('turns a quarter turn clockwise (y points down)', () => {
    expect(
      ckey(
        rot(
          [
            [0, 0],
            [1, 0],
          ],
          1,
        ),
      ),
    ).toBe(
      ckey([
        [0, 0],
        [0, 1],
      ]),
    );
  });
  it('four quarter turns give the original shape', () => {
    expect(ckey(rot(F, 4))).toBe(ckey(F));
  });
  it('tells a chiral shape from its mirror image', () => {
    const turns = rkeys(F);
    expect(turns).not.toContain(ckey(mir(F)));
  });
  it('normalises to the origin', () => {
    expect(
      norm([
        [3, 4],
        [4, 4],
      ]),
    ).toEqual([
      [0, 0],
      [1, 0],
    ]);
  });
});
