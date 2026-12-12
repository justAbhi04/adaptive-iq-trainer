// Scoring: turns answers into IQ-style numbers.
//
// Ability is estimated with a three-parameter logistic item response model (3PL):
//   P(correct | theta) = c + (1 - c) / (1 + exp(-1.7 (theta - b)))
// where b is the assumed difficulty of the question level and c = 1 / (number of options)
// is the chance of guessing. The estimate is the posterior mean of theta under a
// standard normal prior, computed on a grid. Scores are 100 + 15 * theta, clamped to 55-145.
//
// These difficulties are assumptions, not values fitted to real test-takers, so every
// score here is a rough estimate (see README, "Known limitations").

import { AREAS, genQ } from './generators/index.js';

/** Assumed difficulty (b) for each question level. */
export const BD = { 1: -1, 2: 0, 3: 1 };

/** Typical seconds per question for each area at medium level. */
export const EXP = { Pattern: 40, Spatial: 40, Sequences: 30, Verbal: 18, Logic: 40, Math: 50, Memory: 10 };

/** Level multipliers for the typical time. */
export const LF = { 1: 0.8, 2: 1, 3: 1.25 };

/** Posterior-mean ability for items [{ l: level, ok: boolean, m: number of options }]. */
export function theta(items) {
  if (!items.length) return null;
  const grid = [];
  const logp = [];
  for (let th = -4; th <= 4.0001; th += 0.05) {
    let s = (-th * th) / 2;
    for (const it of items) {
      const c = 1 / it.m;
      const p = c + (1 - c) / (1 + Math.exp(-1.7 * (th - BD[it.l])));
      s += Math.log(it.ok ? p : 1 - p);
    }
    grid.push(th);
    logp.push(s);
  }
  const mx = Math.max(...logp);
  let num = 0;
  let den = 0;
  logp.forEach((s, i) => {
    const w = Math.exp(s - mx);
    num += grid[i] * w;
    den += w;
  });
  return num / den;
}

export const clampIQ = (v) => Math.max(55, Math.min(145, Math.round(v)));
export const thIQ = (t) => (t == null ? null : clampIQ(100 + 15 * t));

/** Older, non-adaptive tests scored by share correct. Kept so saved history still displays. */
export const iqOld = (k, t) => Math.max(70, Math.min(145, Math.round(100 + (15 * (k / t - 0.5)) / 0.17)));

/** Area score from a { k, t, p } summary, preferring the stored model score. */
export const ptsOf = (x) => (!x ? null : Number.isFinite(x.p) ? x.p : x.t ? iqOld(x.k, x.t) : null);

/** Typical time in seconds for a question meta. */
export const expT = (m) => EXP[m.a] * LF[m.l];

/**
 * Speed score from the median ratio of answer time to typical time, over correct answers only.
 * Twice as fast as typical scores 125; half as fast scores 75. Needs at least 3 correct answers.
 */
export function speedOf(metas, ans, qs, times) {
  const r = [];
  metas.forEach((m, i) => {
    if (ans[i] === qs[i].a && times[i] > 0) r.push(times[i] / expT(m));
  });
  if (r.length < 3) return null;
  r.sort((a, b) => a - b);
  const k = r.length;
  const med = k % 2 ? r[(k - 1) / 2] : (r[k / 2 - 1] + r[k / 2]) / 2;
  return clampIQ(100 - 25 * Math.log2(med));
}

/** Score a finished run: per-area counts and model scores, total correct and overall score. */
export function scoreRun(metas, ans) {
  const qs = metas.map(genQ);
  const ok = (i) => ans[i] === qs[i].a;
  const cats = {};
  AREAS.forEach((a) => {
    const ix = qs.map((q, i) => (q.c === a ? i : -1)).filter((i) => i >= 0);
    cats[a] = {
      k: ix.filter(ok).length,
      t: ix.length,
      p: ix.length ? thIQ(theta(ix.map((i) => ({ l: metas[i].l, ok: ok(i), m: qs[i].o.length })))) : null,
    };
  });
  return {
    qs,
    cats,
    n: qs.filter((q, i) => ok(i)).length,
    iq: thIQ(theta(qs.map((q, i) => ({ l: metas[i].l, ok: ok(i), m: q.o.length })))),
  };
}

export const bandOf = (iq) =>
  iq >= 130
    ? 'Very high range'
    : iq >= 120
      ? 'High range'
      : iq >= 110
        ? 'Above-average range'
        : iq >= 90
          ? 'Average range'
          : iq >= 80
            ? 'Below-average range'
            : 'Low range';
