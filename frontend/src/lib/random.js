// Seedable randomness and small text helpers shared by every question generator.
//
// Generators never call Math.random directly. They use R(), pk(), shuf() and pickN(),
// which read the module-level `rnd` function. `withSeed` swaps that function for a
// seeded one, so the same seed always rebuilds the same question. That is how saved
// tests, daily challenges and mistake-deck cards are re-created later from a few numbers.

let rnd = Math.random;

/** Random integer in [0, n). */
export const R = (n) => Math.floor(rnd() * n);

/** Mulberry32: small, fast, deterministic PRNG returning floats in [0, 1). */
export const mul = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** FNV-1a hash of the joined arguments, as an unsigned 32-bit integer. */
export const hsh = (...a) => {
  let h = 2166136261;
  for (const ch of a.join('|')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** Run `fn` with all generator randomness driven by `seed`, then restore the previous source. */
export function withSeed(seed, fn) {
  const old = rnd;
  rnd = mul(seed);
  try {
    return fn();
  } finally {
    rnd = old;
  }
}

/** Fisher-Yates shuffle returning a new array. */
export const shuf = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = R(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const pickN = (a, n) => shuf(a).slice(0, n);
export const pk = (a) => a[R(a.length)];

export const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export const art = (w) => (/^[aeiou]/i.test(w) ? 'an' : 'a');

/**
 * Build a multiple-choice question.
 * Adds the correct answer, then distinct distractors until there are `n` options,
 * shuffles them and records the index of the correct one in `a`.
 */
export function mk(c, q, ans, dis, n) {
  const o = [String(ans)];
  for (const d of dis) {
    if (o.length >= n) break;
    if (d != null && !o.includes(String(d))) o.push(String(d));
  }
  const s = shuf(o);
  return Object.assign(q, { c, o: s, a: s.indexOf(String(ans)) });
}
