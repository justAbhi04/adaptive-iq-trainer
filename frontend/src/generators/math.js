// Math area: everyday word problems (work rates, discounts, ages, trains, doubling,
// percentages, handshakes, clock angles), including classic trick questions at level 3.

import { R, pk, mk, lc } from '../lib/random.js';
import { NF, NM } from '../content/names.js';

const nf = (v) => String(+v.toFixed(2));

const usd = (v) => '$' + (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2));

export function genMath(L) {
  const t = pk(
    [
      [9, 1, 4],
      [0, 2, 3, 6, 7],
      [5, 8, 10, 0],
    ][L - 1],
  );
  const P1 = pk(NF.concat(NM)),
    P2 = pk(NF.concat(NM).filter((x) => x !== P1));
  if (t === 0) {
    const [a, b, hh] = pk(
        L === 3
          ? [
              [2, 6, 1.5],
              [2, 3, 1.2],
              [3, 3, 1.5],
              [4, 6, 2.4],
            ]
          : [
              [3, 6, 2],
              [4, 12, 3],
              [6, 12, 4],
              [10, 15, 6],
              [12, 24, 8],
              [4, 4, 2],
              [6, 6, 3],
              [5, 20, 4],
            ],
      ),
      hr = (v) => `${nf(v)} hours`;
    return mk(
      'Math',
      {
        p: `${P1} can paint a fence in ${a} hours. ${P2} can paint the same fence in ${b} hours. Working together, how long do they take?`,
        w: `Each hour ${P1} paints 1/${a} of the fence and ${P2} 1/${b}. Together they finish in ${a} × ${b} ÷ (${a} + ${b}) = ${nf(hh)} hours.`,
        h: 'Work out what fraction of the fence each person paints in one hour, then add them.',
      },
      hr(hh),
      [hr((a + b) / 2), hr(a + b), hr(Math.abs(a - b) || hh + 1), hr(Math.min(a, b)), hr(hh + 0.5)],
      4,
    );
  }
  if (t === 1) {
    const p = L === 1 ? pk([50, 25, 20]) : pk([10, 20, 25, 40, 50]),
      O = 20 * (R(10) + 1),
      X = (O * (100 - p)) / 100;
    return mk(
      'Math',
      {
        p: `A jacket costs ${usd(X)} after a ${p}% discount. What was the original price?`,
        w: `${usd(X)} is ${100 - p}% of the original price, and ${usd(X)} ÷ ${nf((100 - p) / 100)} = ${usd(O)}.`,
        h: `The sale price is ${100 - p}% of the original price, not the other way round.`,
      },
      usd(O),
      [usd(X * (1 + p / 100)), usd(X + p), usd(O + 10), usd(O - 10)],
      4,
    );
  }
  if (t === 2) {
    const a = R(8) + 5,
      b = R(9) + 2,
      x = 2 * a + b,
      pr = NF.includes(P1) ? 'she' : 'he';
    return mk(
      'Math',
      {
        p: `${a} years ago, ${P1} was half the age ${pr} will be in ${b} years. How old is ${P1} now?`,
        w: `At ${x}, ${P1} was ${x - a} ${a} years ago and will be ${x + b} in ${b} years, and ${x - a} is half of ${x + b}.`,
        h: 'Try one of the answers: how old would the person have been then, and how old will they be?',
      },
      x,
      [a + b, 2 * a, 2 * b + a, x + 2, x - 2],
      4,
    );
  }
  if (t === 3) {
    const v = pk([10, 15, 20, 25]),
      t1 = pk([6, 8, 10, 12]),
      t2 = pk([10, 12, 15, 20, 30]),
      Ln = v * t1,
      B = v * t2,
      s = (x) => `${x} seconds`;
    return mk(
      'Math',
      {
        p: `A ${Ln}-metre train passes a signal post in ${t1} seconds. At the same speed, how long does it take to cross a ${B}-metre bridge completely?`,
        w: `The train covers its own ${Ln} m in ${t1} seconds, so it moves ${v} m a second. To clear the bridge it must travel the bridge plus its own length, ${B + Ln} m, which takes ${t1 + t2} seconds.`,
        h: 'Find the train’s speed first. To clear the bridge, the back of the train has to get across too.',
      },
      s(t1 + t2),
      [s(t2), s(t2 + 2 * t1), s(Math.abs(t2 - t1) || t2 + 1), s(t1 + t2 + 5)],
      4,
    );
  }
  if (t === 4) {
    const v1 = 10 * (R(5) + 4),
      v2 = 10 * (R(5) + 4),
      hh = L === 1 ? pk([2, 3]) : pk([1.5, 2, 2.5, 3, 4]),
      D = (v1 + v2) * hh,
      hr = (x) => `${nf(x)} hours`;
    return mk(
      'Math',
      {
        p: `Two trains start ${D} km apart and travel toward each other, one at ${v1} km/h and the other at ${v2} km/h. How long until they meet?`,
        w: `Together they close the gap at ${v1 + v2} km/h, and ${D} ÷ ${v1 + v2} = ${nf(hh)} hours.`,
        h: 'Add the two speeds to find how fast the gap between them shrinks.',
      },
      hr(hh),
      [hr(hh * 2), hr(D / Math.max(v1, v2)), hr(hh + 1), hr(hh / 2)],
      4,
    );
  }
  if (t === 5) {
    const s = pk([0.05, 0.1, 0.15, 0.2, 0.25, 0.4]),
      D = pk([1, 2, 3, 5]),
      T = 2 * s + D,
      [X, Bg, Sm] = pk([
        ['A bat and a ball', 'The bat', 'the ball'],
        ['A notebook and a pen', 'The notebook', 'the pen'],
        ['A sandwich and a drink', 'The sandwich', 'the drink'],
      ]),
      m = (v) => '$' + v.toFixed(2);
    return mk(
      'Math',
      {
        p: `${X} cost ${m(T)} together. ${Bg} costs ${m(D)} more than ${Sm}. How much is ${Sm}?`,
        w: `If ${Sm} is ${m(s)}, ${lc(Bg)} is ${m(s + D)}, and together that makes ${m(T)}. The quick answer, ${m(T - D)}, would make the gap only ${m(2 * D - T)}.`,
        h: `Call the price of ${Sm} x. Then ${lc(Bg)} is x + ${m(D)}, and the two add up to ${m(T)}.`,
      },
      m(s),
      [m(T - D), m(s + 0.05), m(s + 0.1), m(s + 0.5)],
      4,
    );
  }
  if (t === 6) {
    const n = R(40) + 12,
      f = pk([
        ['a quarter', 2],
        ['half', 1],
        ['an eighth', 3],
      ]);
    return mk(
      'Math',
      {
        p: `A patch of lily pads doubles in size every day. It covers the whole pond on day ${n}. On which day did it cover ${f[0]} of the pond?`,
        w: `Work backwards, halving each day: the patch was ${f[0]} the size ${f[1]} day${f[1] > 1 ? 's' : ''} earlier, on day ${n - f[1]}.`,
        h: 'Work backwards from the last day. How big was the patch one day earlier?',
      },
      `Day ${n - f[1]}`,
      [`Day ${Math.round(n / 2 ** f[1])}`, `Day ${Math.round(n / 2)}`, `Day ${n - f[1] - 1}`, `Day ${n - 4}`],
      4,
    );
  }
  if (t === 7) {
    const a = pk([3, 4, 5, 6]),
      tm = pk([4, 5, 6, 10]),
      m = pk([2 * a, 3 * a, 10]),
      r = 1 + R(3),
      w = m * r,
      mn = (x) => `${x} minutes`;
    return mk(
      'Math',
      {
        p: `${a} machines make ${a} widgets in ${tm} minutes. How long do ${m} machines take to make ${w} widgets?`,
        w: `Each machine makes one widget every ${tm} minutes. With ${m} machines, each must make ${r} widget${r > 1 ? 's' : ''}, which takes ${r} × ${tm} = ${r * tm} minutes.`,
        h: 'How long does one machine take to make one widget?',
      },
      mn(r * tm),
      [mn(w), mn(tm), mn(Math.round((tm * w) / a)), mn(r * tm + tm), mn(2 * r * tm), mn(r * tm + 1), mn(r * tm + 2), mn(r * tm + 5)],
      4,
    );
  }
  if (t === 8) {
    const p = pk([10, 20, 30, 50]),
      q = (p * p) / 100;
    return mk(
      'Math',
      {
        p: `A price goes up by ${p}% and then down by ${p}%. Overall, how has it changed?`,
        w: `Try it with $100: up ${p}% makes $${100 + p}, and down ${p}% of that makes $${nf(((100 + p) * (100 - p)) / 100)}, which is ${nf(q)}% less than $100.`,
        h: 'Try it with a starting price of $100.',
      },
      `${nf(q)}% lower`,
      ['No change', `${nf(q)}% higher`, `${p / 5}% lower`, `${2 * p}% lower`],
      4,
    );
  }
  if (t === 9) {
    const n = L === 1 ? R(3) + 4 : R(7) + 4,
      a = (n * (n - 1)) / 2;
    return mk(
      'Math',
      {
        p: `${n} people each shake hands with every other person once. How many handshakes are there?`,
        w: `Each person shakes ${n - 1} hands, which counts every handshake twice: ${n} × ${n - 1} ÷ 2 = ${a}.`,
        h: 'How many hands does each person shake? Then ask whether each handshake got counted twice.',
      },
      a,
      [n * (n - 1), n * n, a + n, a - 1],
      4,
    );
  }
  const hr = R(11) + 1,
    m = pk([10, 15, 20, 30, 40, 45, 50]),
    hh = 30 * hr + m / 2,
    mm = 6 * m,
    d0 = Math.abs(hh - mm),
    an = Math.min(d0, 360 - d0),
    naive = Math.min(Math.abs(30 * hr - mm), 360 - Math.abs(30 * hr - mm)),
    deg = (x) => `${nf(x)}°`;
  return mk(
    'Math',
    {
      p: `What is the angle between the hour hand and the minute hand of a clock at ${hr}:${String(m).padStart(2, '0')}?`,
      w: `The minute hand is at ${mm}°. The hour hand has moved on from the ${hr}, to ${nf(hh)}°. The smaller gap between them is ${deg(an)}.`,
      h: 'Each hour mark is 30°. The hour hand also creeps forward, half a degree for every minute.',
    },
    deg(an),
    [deg(naive), deg(an + 15), deg(Math.abs(an - 15)), deg(an + 30), deg(an + 7.5)],
    4,
  );
}
