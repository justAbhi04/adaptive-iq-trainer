// Entry point for question generation.
//
// A question is fully described by a small "meta" object: { a: area, l: level 1-3, s: seed }.
// genQ(meta) rebuilds the exact same question every time, so tests, daily challenges and
// mistake-deck cards only need to store metas, never the questions themselves.

import { withSeed } from '../lib/random.js';
import { genPattern } from './pattern.js';
import { genSpatial } from './spatial.js';
import { genSeq } from './sequences.js';
import { genVerbal } from './verbal.js';
import { genLogic } from './logic.js';
import { genMath } from './math.js';
import { genMemory } from './memory.js';

export const AREAS = ['Pattern', 'Spatial', 'Sequences', 'Verbal', 'Logic', 'Math', 'Memory'];

export const GEN = {
  Pattern: genPattern,
  Spatial: genSpatial,
  Sequences: genSeq,
  Verbal: genVerbal,
  Logic: genLogic,
  Math: genMath,
  Memory: genMemory,
};

const cache = new Map();

/** Rebuild the question for a meta. Results are cached because charts and reviews ask often. */
export function genQ(m) {
  const k = `${m.a}|${m.l}|${m.s}`;
  if (cache.has(k)) return cache.get(k);
  const q = withSeed(m.s, () => GEN[m.a](m.l));
  cache.set(k, q);
  return q;
}

/** For tests: forget cached questions. */
export const clearQuestionCache = () => cache.clear();
