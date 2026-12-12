import { describe, it, expect } from 'vitest';
import { okRec, okMeta } from '../src/records.js';

describe('record validation', () => {
  it('accepts a test record and fills defaults', () => {
    const r = okRec({ id: 't1', kind: 'test', ans: [0, 1, -1], iq: 130, cats: { Pattern: { k: 1, t: 2, p: 104 } } });
    expect(r.kind).toBe('test');
    expect(r.cats.Pattern).toEqual({ k: 1, t: 2, p: 104 });
    expect(r.cats.Memory).toEqual({ k: 0, t: 0, p: null });
    expect(r.metas).toBeNull();
  });
  it('rejects unknown kinds, bad ids and bad data', () => {
    expect(okRec(null)).toBeNull();
    expect(okRec({ id: 'x', kind: 'nope' })).toBeNull();
    expect(okRec({ id: '../etc', kind: 'stats' })).toBeNull();
    expect(okRec({ id: 'c1', kind: 'card', meta: { a: 'Cooking', l: 2, s: 1 } })).toBeNull();
    expect(okRec({ id: 'y1', kind: 'daily', date: 'yesterday', ans: [] })).toBeNull();
  });
  it('cleans answers and clamps scores', () => {
    const r = okRec({ id: 't2', kind: 'test', ans: [0, 'x', 2.5], iq: 9999 });
    expect(r.ans).toEqual([0, -1, -1]);
    expect(r.iq).toBe(145);
  });
  it('validates question metas', () => {
    expect(okMeta({ a: 'Logic', l: 3, s: 42 })).toBe(true);
    expect(okMeta({ a: 'Logic', l: 4, s: 42 })).toBe(false);
  });
});
