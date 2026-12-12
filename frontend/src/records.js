// Validation for saved records. Anything read from storage or the server goes through
// okRec before the app uses it, so a corrupted or hand-edited record can't break the page.
//
// Record kinds:
//   test  - a finished 28-question test
//   daily - a finished daily challenge
//   drill - a finished practice drill (summary only)
//   card  - a question in the mistake deck, with its Leitner box and due day
//   stats - running totals (how many cards have been mastered)

import { AREAS } from './generators/index.js';
import { clampIQ } from './scoring.js';

export const KINDS = ['test', 'daily', 'drill', 'card', 'stats'];

export const okMeta = (m) => !!m && AREAS.includes(m.a) && [1, 2, 3].includes(m.l) && Number.isFinite(m.s);

const okNums = (a, f) => (Array.isArray(a) ? a.map((x) => (Number.isFinite(x) ? x : f)) : null);

export function okCats(c) {
  const o = {};
  AREAS.forEach((a) => {
    const x = c && c[a];
    o[a] = { k: +(x && x.k) || 0, t: +(x && x.t) || 0, p: x && Number.isFinite(x.p) ? x.p : null };
  });
  return o;
}

const cleanMetas = (ms) => (Array.isArray(ms) && ms.every(okMeta) ? ms.map((m) => ({ a: m.a, l: m.l, s: m.s })) : null);
const cleanAns = (a) => a.map((x) => (Number.isInteger(x) ? x : -1));

/** Return a clean copy of a record, or null if it isn't a valid record. */
export function okRec(r) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(r.id)) return null;
  if (r.kind === 'test' && Array.isArray(r.ans) && r.ans.length > 0 && r.ans.length <= 40) {
    return {
      id: r.id,
      kind: 'test',
      gv: +r.gv || 0,
      metas: cleanMetas(r.metas),
      at: +r.at || 0,
      ans: cleanAns(r.ans),
      times: okNums(r.times, 0),
      used: +r.used || 0,
      out: !!r.out,
      n: +r.n || 0,
      of: +r.of || r.ans.length,
      iq: clampIQ(+r.iq || 100),
      speed: Number.isFinite(r.speed) ? r.speed : null,
      cats: okCats(r.cats),
    };
  }
  if (r.kind === 'daily' && /^\d{4}-\d\d-\d\d$/.test(r.date) && Array.isArray(r.ans)) {
    return {
      id: r.id,
      kind: 'daily',
      date: r.date,
      at: +r.at || 0,
      metas: cleanMetas(r.metas),
      ans: cleanAns(r.ans),
      times: okNums(r.times, 0),
      used: +r.used || 0,
      n: +r.n || 0,
      of: +r.of || 7,
      gv: +r.gv || 0,
      cats: okCats(r.cats),
    };
  }
  if (r.kind === 'drill' && AREAS.includes(r.cat)) {
    return { id: r.id, kind: 'drill', cat: r.cat, n: +r.n || 0, of: +r.of || 6, at: +r.at || 0 };
  }
  if (r.kind === 'card' && okMeta(r.meta)) {
    return {
      id: r.id,
      kind: 'card',
      meta: { a: r.meta.a, l: r.meta.l, s: r.meta.s },
      box: r.box === 2 ? 2 : 1,
      due: +r.due || 0,
      at: +r.at || 0,
    };
  }
  if (r.kind === 'stats') return { id: 'stats', kind: 'stats', mastered: +r.mastered || 0 };
  return null;
}
