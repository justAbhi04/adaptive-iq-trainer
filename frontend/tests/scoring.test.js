import { describe, it, expect } from 'vitest';
import { theta, thIQ, clampIQ, speedOf, scoreRun, ptsOf, iqOld } from '../src/scoring.js';
import { genQ, AREAS } from '../src/generators/index.js';
import { hsh } from '../src/lib/random.js';

const items = (n, ok, l = 2, m = 4) => Array.from({ length: n }, () => ({ l, ok, m }));

describe('ability model', () => {
  it('scores all-right above all-wrong, symmetric around 100', () => {
    const hi = thIQ(theta(items(10, true)));
    const lo = thIQ(theta(items(10, false)));
    expect(hi).toBeGreaterThan(115);
    expect(lo).toBeLessThan(85);
  });
  it('rewards hard questions more than easy ones', () => {
    expect(theta(items(4, true, 3))).toBeGreaterThan(theta(items(4, true, 1)));
  });
  it('penalises misses on easy questions more than on hard ones', () => {
    expect(theta(items(4, false, 1))).toBeLessThan(theta(items(4, false, 3)));
  });
  it('returns null with no answers and clamps to 55-145', () => {
    expect(theta([])).toBeNull();
    expect(thIQ(null)).toBeNull();
    expect(clampIQ(300)).toBe(145);
    expect(clampIQ(-5)).toBe(55);
  });
  it('still reads older saved scores', () => {
    expect(ptsOf({ k: 5, t: 5, p: null })).toBe(iqOld(5, 5));
    expect(ptsOf({ k: 3, t: 5, p: 112 })).toBe(112);
    expect(ptsOf({ k: 0, t: 0, p: null })).toBeNull();
  });
});

describe('speed score', () => {
  const metas = AREAS.map((a, i) => ({ a, l: 2, s: hsh('sp', i) }));
  const qs = metas.map(genQ);
  const ans = qs.map((q) => q.a);
  it('is 100 at the typical pace, higher when faster', () => {
    const typical = metas.map((m) => ({ Pattern: 40, Spatial: 40, Sequences: 30, Verbal: 18, Logic: 40, Math: 50, Memory: 10 })[m.a]);
    expect(speedOf(metas, ans, qs, typical)).toBe(100);
    expect(
      speedOf(
        metas,
        ans,
        qs,
        typical.map((t) => t / 2),
      ),
    ).toBe(125);
    expect(
      speedOf(
        metas,
        ans,
        qs,
        typical.map((t) => t * 2),
      ),
    ).toBe(75);
  });
  it('needs at least three correct answers', () => {
    const wrong = ans.map((a, i) => (i < 2 ? a : (a + 1) % qs[i].o.length));
    expect(
      speedOf(
        metas,
        wrong,
        qs,
        metas.map(() => 10),
      ),
    ).toBeNull();
  });
});

describe('scoreRun', () => {
  it('counts per area and overall', () => {
    const metas = [];
    AREAS.forEach((a) => [1, 2, 3, 2].forEach((l, j) => metas.push({ a, l, s: hsh('run', a, j) })));
    const qs = metas.map(genQ);
    const perfect = scoreRun(
      metas,
      qs.map((q) => q.a),
    );
    expect(perfect.n).toBe(28);
    AREAS.forEach((a) => expect(perfect.cats[a]).toMatchObject({ k: 4, t: 4 }));
    const none = scoreRun(
      metas,
      qs.map(() => -1),
    );
    expect(none.n).toBe(0);
    expect(perfect.iq).toBeGreaterThan(none.iq);
  });
});
