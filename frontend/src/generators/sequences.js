// Sequences area: number and letter series.
// Level 1: constant steps and ratios. Level 2: growing gaps, alternating steps,
// squares and running sums. Level 3: doubling plus a constant, two interleaved
// series and letters with growing jumps.

import { R, pk, mk, AL } from '../lib/random.js';

export function genSeq(L) {
  const t = pk(
    [
      [0, 1, 8],
      [2, 3, 5, 6],
      [4, 7, 9],
    ][L - 1],
  );
  let terms,
    ans,
    w,
    dis,
    lt = false,
    h;
  if (t === 0) {
    const s = R(20) + 2,
      d = R(9) + 3;
    terms = [0, 1, 2, 3, 4].map((i) => s + i * d);
    ans = s + 5 * d;
    w = `Add ${d} each time.`;
    dis = [ans + 1, ans - 1, ans + d, ans + 2];
    h = 'Find the difference between neighbouring numbers.';
  } else if (t === 1) {
    const s = R(4) + 1,
      r = R(2) + 2;
    terms = [0, 1, 2, 3, 4].map((i) => s * r ** i);
    ans = s * r ** 5;
    const l = terms[4];
    w = `Multiply by ${r} each time: ${l} × ${r} = ${ans}.`;
    dis = [l + (l - terms[3]), ans + r, ans - s, ans * 2];
    h = 'The numbers grow fast. Divide each one by the number before it.';
  } else if (t === 2) {
    const s = R(10) + 1,
      d0 = R(4) + 1,
      inc = R(3) + 1,
      g = [];
    terms = [s];
    for (let i = 0; i < 4; i++) {
      g.push(d0 + i * inc);
      terms.push(terms[i] + g[i]);
    }
    const nx = d0 + 4 * inc;
    ans = terms[4] + nx;
    w = `The gaps grow by ${inc} each time (${g.join(', ')}), so the next gap is ${nx}.`;
    dis = [terms[4] + g[3], ans + inc, ans + 1, ans - 1];
    h = 'Write down the gaps between the numbers. Do the gaps follow a pattern of their own?';
  } else if (t === 3) {
    const s = R(15) + 10,
      a = R(6) + 3,
      b = R(a - 1) + 1;
    terms = [s];
    for (let i = 0; i < 6; i++) terms.push(terms[i] + (i % 2 ? -b : a));
    ans = terms[6] + a;
    w = `The steps take turns: add ${a}, then subtract ${b}. After ${terms[6]} comes an add-${a} step.`;
    dis = [terms[6] - b, ans + 1, ans - 1, terms[6] + b];
    h = 'Look at each step on its own: up or down, and by how much? Do the steps take turns?';
  } else if (t === 4) {
    const s = R(6) + 4,
      k = pk([-3, -2, -1, 1, 2, 3]);
    terms = [s];
    for (let i = 0; i < 4; i++) terms.push(terms[i] * 2 + k);
    ans = terms[4] * 2 + k;
    w = `Double each number, then ${k > 0 ? 'add' : 'subtract'} ${Math.abs(k)}: ${terms[4]} × 2 ${k > 0 ? '+' : '−'} ${Math.abs(k)} = ${ans}.`;
    dis = [terms[4] * 2, ans + 2 * k, ans + 1, ans - 1];
    h = 'Compare each number with double the one before it.';
  } else if (t === 5) {
    const m = R(6) + 2,
      k = R(7) - 3;
    terms = [0, 1, 2, 3, 4].map((i) => (m + i) ** 2 + k);
    ans = (m + 5) ** 2 + k;
    const ks = k ? ` ${k > 0 ? 'plus' : 'minus'} ${Math.abs(k)}` : '';
    w = `These are the square numbers ${m}², ${m + 1}², ${m + 2}² and so on${ks}. Next is ${m + 5}²${k ? (k > 0 ? ' + ' : ' − ') + Math.abs(k) : ''} = ${ans}.`;
    dis = [ans + 1, ans - 1, terms[4] + (terms[4] - terms[3]), ans + 2];
    h = 'Are these numbers close to square numbers, like 16, 25, 36 and 49?';
  } else if (t === 6) {
    const a = R(5) + 1,
      b = R(5) + 2;
    terms = [a, b];
    for (let i = 0; i < 4; i++) terms.push(terms[i] + terms[i + 1]);
    const x = terms[4],
      y = terms[5];
    ans = x + y;
    w = `Each number is the sum of the two before it: ${x} + ${y} = ${ans}.`;
    dis = [ans + 1, y + (y - x), 2 * y, ans - 1];
    h = 'Try adding two neighbouring numbers together.';
  } else if (t === 7) {
    const p = R(9) + 1,
      dp = R(4) + 2,
      q = R(30) + 40,
      dq = -(R(4) + 2);
    terms = [];
    for (let i = 0; i < 7; i++) terms.push(i % 2 ? q + dq * ((i - 1) / 2) : p + dp * (i / 2));
    ans = q + dq * 3;
    w = `Two series take turns. The odd places go up by ${dp} (${p}, ${p + dp}, ${p + 2 * dp} …) and the even places go down by ${-dq} (${q}, ${q + dq}, ${q + 2 * dq}, then ${ans}).`;
    dis = [p + dp * 4, ans + dq, ans - 1, ans + 1];
    h = 'Split the sequence into the 1st, 3rd, 5th… numbers and the 2nd, 4th, 6th… numbers.';
  } else if (t === 8) {
    const k = R(3) + 2,
      s = R(26 - 5 * k);
    terms = [0, 1, 2, 3, 4].map((i) => AL[s + i * k]);
    ans = AL[s + 5 * k];
    lt = true;
    w = `Each letter jumps ${k} places forward. ${terms[4]} is letter ${s + 4 * k + 1}, so next is letter ${s + 5 * k + 1}: ${ans}.`;
    dis = [AL[s + 5 * k - 1], AL[s + 5 * k + 1], AL[s + 5 * k - 2], AL[s + 5 * k + 2]];
    h = 'Turn each letter into its place in the alphabet (A = 1, B = 2 …).';
  } else {
    const s = R(8);
    let x = s;
    terms = [AL[x]];
    for (let j = 1; j <= 4; j++) {
      x += j;
      terms.push(AL[x]);
    }
    const y = x + 5;
    ans = AL[y];
    lt = true;
    w = `The jumps grow by one: +1, +2, +3, +4, so next is +5. ${terms[4]} is letter ${x + 1}, so the answer is letter ${y + 1}: ${ans}.`;
    dis = [AL[y - 1], AL[y + 1], AL[x + 4], AL[y + 2]];
    h = 'Turn the letters into numbers (A = 1) and look at the gaps between them.';
  }
  const pad = lt ? [3, 5, 7].map((k) => AL[(AL.indexOf(ans) + k) % 26]) : [ans + 3, ans - 3, ans + 5, ans + 7];
  return mk(
    'Sequences',
    { p: lt ? 'Which letter comes next?' : 'What number comes next?', seq: terms.join(', ') + ', ?', w, h },
    ans,
    dis.concat(pad),
    4,
  );
}
