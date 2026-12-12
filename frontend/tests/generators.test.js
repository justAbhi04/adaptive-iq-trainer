import { describe, it, expect } from 'vitest';
import { AREAS, GEN, genQ, clearQuestionCache } from '../src/generators/index.js';
import { hsh } from '../src/lib/random.js';

const RUNS = 400; // per area and level; 7 areas x 3 levels x 400 = 8,400 questions

describe('question generators', () => {
  for (const a of AREAS) {
    for (const l of [1, 2, 3]) {
      it(`${a} level ${l} always produces a well-formed question`, () => {
        for (let i = 0; i < RUNS; i++) {
          const q = genQ({ a, l, s: hsh('test', a, l, i) });
          expect(q.c).toBe(a);
          expect(Array.isArray(q.o)).toBe(true);
          expect(q.o.length).toBeGreaterThanOrEqual(a === 'Logic' ? 3 : 4);
          expect(q.o.length).toBeLessThanOrEqual(6);
          expect(new Set(q.o).size).toBe(q.o.length); // no duplicate options
          expect(q.a).toBeGreaterThanOrEqual(0);
          expect(q.a).toBeLessThan(q.o.length);
          expect(typeof q.p).toBe('string');
          expect(q.w.length).toBeGreaterThan(10); // explanation
          expect(q.h.length).toBeGreaterThan(10); // hint
          expect(JSON.stringify(q)).not.toMatch(/undefined|NaN|null/);
          if (a === 'Memory') {
            expect(q.mem).toBeTruthy();
            expect(q.ms).toBeGreaterThan(1000);
          }
        }
      });
    }
  }

  it('rebuilds exactly the same question from the same seed', () => {
    const m = { a: 'Spatial', l: 3, s: 987654 };
    const first = JSON.stringify(genQ(m));
    clearQuestionCache();
    expect(JSON.stringify(genQ(m))).toBe(first);
  });

  it('gives different questions for different seeds', () => {
    const seen = new Set();
    for (let i = 0; i < 50; i++) seen.add(JSON.stringify(genQ({ a: 'Sequences', l: 2, s: hsh('vary', i) })));
    expect(seen.size).toBeGreaterThan(40);
  });

  it('exposes a generator for every area', () => {
    expect(Object.keys(GEN).sort()).toEqual([...AREAS].sort());
  });
});
