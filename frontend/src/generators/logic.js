// Logic area: orderings, syllogisms with made-up words, if-then reasoning,
// letter codes, calendar puzzles and family relations.

import { R, pk, shuf, pickN, mk, cap, lc, AL } from '../lib/random.js';
import { NF, NM } from '../content/names.js';

export const NONCE = [
  'bloops',
  'razzies',
  'lazzies',
  'zibs',
  'flarns',
  'glorps',
  'wumps',
  'daxes',
  'blickets',
  'toves',
  'snarks',
  'mimsies',
];

export const ATTR = [
  ['taller', 'shorter', 'tallest', 'shortest'],
  ['older', 'younger', 'oldest', 'youngest'],
  ['faster', 'slower', 'fastest', 'slowest'],
  ['heavier', 'lighter', 'heaviest', 'lightest'],
];

export const COND = [
  { p: 'it is raining', np: 'it is not raining', q: 'the match is cancelled', nq: 'the match is not cancelled' },
  { p: 'the light is red', np: 'the light is not red', q: 'the cars stop', nq: 'the cars do not stop' },
  { p: 'Sam is at work', np: 'Sam is not at work', q: 'his car is in the lot', nq: 'his car is not in the lot' },
  { p: 'the switch is on', np: 'the switch is off', q: 'the fan spins', nq: 'the fan does not spin' },
  {
    p: 'a card shows a vowel',
    np: 'a card does not show a vowel',
    q: 'it has an even number on the back',
    nq: 'it does not have an even number on the back',
  },
  { p: 'the shop is open', np: 'the shop is closed', q: 'the sign is lit', nq: 'the sign is not lit' },
];

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function genLogic(L) {
  const t = pk(
    [
      [0, 2, 3, 4],
      [0, 1, 2, 5],
      [1, 2, 3, 5],
    ][L - 1],
  );
  if (t === 0) {
    const n = L === 1 ? 4 : 5,
      nm = pickN(NF.concat(NM), n),
      at = pk(ATTR);
    const st = shuf(
      [...Array(n - 1)].map((_, i) => (R(2) ? `${nm[i]} is ${at[0]} than ${nm[i + 1]}.` : `${nm[i + 1]} is ${at[1]} than ${nm[i]}.`)),
    );
    const ch = [
        ['t', 0],
        ['t', 1],
        ['b', 0],
        ['b', 1],
      ].concat(n === 5 ? [['m', 2]] : []),
      [sd, o] = pk(ch),
      idx = sd === 't' ? o : sd === 'b' ? n - 1 - o : 2;
    const qq = sd === 'm' ? 'Who is in the middle?' : `Who is the ${o ? 'second ' : ''}${sd === 't' ? at[2] : at[3]}?`;
    return mk(
      'Logic',
      {
        p: `${st.join(' ')} ${qq}`,
        w: `From ${at[2]} to ${at[3]}: ${nm.join(', ')}.`,
        h: 'Draw a line and place each person on it, one statement at a time.',
      },
      nm[idx],
      nm.filter((_, i) => i !== idx),
      n,
    );
  }
  if (t === 1) {
    const [A, B, C] = pickN(NONCE, 3),
      k = L === 2 ? pk([0, 3]) : pk([1, 2, 4, 5]),
      hh = 'Draw a circle for each group. Pick only a statement that has to be true however the circles are drawn.';
    if (k === 5)
      return mk(
        'Logic',
        {
          p: `All ${A} are ${B}. Some ${B} are ${C}. Does it follow that some ${A} are ${C}?`,
          w: `The ${B} that are ${C} might not include any ${A}, so the statements don’t settle it.`,
          h: hh,
        },
        'Can’t tell from this',
        ['Yes', 'No'],
        3,
      );
    const T = [
      [
        `All ${A} are ${B}. All ${B} are ${C}.`,
        `All ${A} are ${C}`,
        [`All ${C} are ${A}`, `No ${A} are ${C}`, `Some ${C} are not ${B}`],
        `Every one of the ${A} is among the ${B}, and every one of the ${B} is among the ${C}, so all ${A} are ${C}.`,
      ],
      [
        `Some ${A} are ${B}. All ${B} are ${C}.`,
        `Some ${A} are ${C}`,
        [`All ${A} are ${C}`, `No ${A} are ${C}`, `All ${C} are ${A}`],
        `The ${A} that are ${B} must also be ${C}, so at least some ${A} are ${C}.`,
      ],
      [
        `No ${A} are ${B}. All ${C} are ${A}.`,
        `No ${C} are ${B}`,
        [`Some ${C} are ${B}`, `All ${B} are ${C}`, `No ${A} are ${C}`],
        `Every one of the ${C} is one of the ${A}, and none of the ${A} are ${B}, so no ${C} can be ${B}.`,
      ],
      [
        `All ${A} are ${B}. No ${B} are ${C}.`,
        `No ${A} are ${C}`,
        [`Some ${A} are ${C}`, `All ${C} are ${A}`, `No ${B} are ${A}`],
        `Every one of the ${A} is one of the ${B}, and none of the ${B} are ${C}, so none of the ${A} are ${C}.`,
      ],
      [
        `Some ${A} are ${B}. No ${B} are ${C}.`,
        `Some ${A} are not ${C}`,
        [`No ${A} are ${C}`, `All ${A} are ${C}`, `Some ${C} are ${A}`],
        `The ${A} that are ${B} can’t be ${C}, so some ${A} are not ${C}. The other ${A} might or might not be.`,
      ],
    ][k];
    return mk('Logic', { p: `${T[0]} Which statement must be true?`, w: T[3], h: hh }, T[1], T[2], 4);
  }
  if (t === 2) {
    const s = pk(COND),
      v = L === 1 ? 2 : L === 2 ? 0 : pk([1, 3]),
      pre = `If ${s.p}, then ${s.q}. You know that `,
      ct = (x) => `You can’t tell whether ${x}`,
      hh = '“If P, then Q” only tells you what happens when P is true. Ask yourself: could Q happen some other way?';
    if (v === 0)
      return mk(
        'Logic',
        { p: `${pre}${s.nq}. What follows?`, w: `Had ${s.p}, then ${s.q}. Since ${s.nq}, it must be that ${s.np}.`, h: hh },
        cap(s.np),
        [cap(s.p), ct(s.p), cap(s.q)],
        4,
      );
    if (v === 1)
      return mk(
        'Logic',
        { p: `${pre}${s.q}. What follows?`, w: `Knowing that ${s.q} doesn’t prove that ${s.p}. Something else could explain it.`, h: hh },
        ct(s.p),
        [cap(s.p), cap(s.np), cap(s.nq)],
        4,
      );
    if (v === 2)
      return mk(
        'Logic',
        { p: `${pre}${s.p}. What follows?`, w: `The rule says that whenever ${s.p}, ${s.q}.`, h: hh },
        cap(s.q),
        [cap(s.nq), ct(s.q), cap(s.np)],
        4,
      );
    return mk(
      'Logic',
      {
        p: `${pre}${s.np}. What follows?`,
        w: `The rule only says what happens when ${s.p}. Otherwise, ${s.q} might or might not be true.`,
        h: hh,
      },
      ct(s.q),
      [cap(s.q), cap(s.nq), cap(s.p)],
      4,
    );
  }
  if (t === 3) {
    const WD = [
        'CAT',
        'DOG',
        'BIRD',
        'FISH',
        'LAMP',
        'TREE',
        'MOON',
        'STAR',
        'RAIN',
        'SNOW',
        'GOLD',
        'ROAD',
        'PARK',
        'MILK',
        'BOOK',
        'DESK',
        'FROG',
        'KITE',
      ],
      s = L === 1 ? 1 : pk([3, -1, -2]),
      sh = (w, k) => [...w].map((ch) => AL[(AL.indexOf(ch) + k + 26) % 26]).join('');
    const ok = (w) =>
        [...w].every((ch) => {
          const i = AL.indexOf(ch) + s;
          return i >= 0 && i < 26;
        }),
      [w1, w2] = pickN(WD.filter(ok), 2),
      ans = sh(w2, s),
      i = R(w2.length),
      alt = ans.slice(0, i) + AL[(AL.indexOf(ans[i]) + 1) % 26] + ans.slice(i + 1);
    return mk(
      'Logic',
      {
        p: `If ${w1} is written in code as ${sh(w1, s)}, how is ${w2} written?`,
        w: `Each letter moves ${Math.abs(s)} place${Math.abs(s) > 1 ? 's' : ''} ${s > 0 ? 'forward' : 'back'} in the alphabet: ${[...w2].map((ch, j) => ch + '→' + ans[j]).join(', ')}.`,
        h: `Compare the first letter of ${w1} with the first letter of its code. How far did it move, and which way?`,
      },
      ans,
      [sh(w2, s + 1), alt, sh(w2, -s), sh(w2, s === 1 ? 2 : 1), [...ans].reverse().join('')],
      4,
    );
  }
  if (t === 4) {
    const PH = [
        ['tomorrow', 1],
        ['yesterday', -1],
        ['the day after tomorrow', 2],
        ['the day before yesterday', -2],
        ['three days from now', 3],
      ],
      [a, b] = pickN(L === 1 ? PH.slice(0, 3) : PH, 2),
      x = R(7),
      today = (x - a[1] + 70) % 7,
      ans = (today + b[1] + 70) % 7,
      vb = (o) => (o < 0 ? 'was' : 'is');
    return mk(
      'Logic',
      {
        p: `If ${a[0]} ${vb(a[1])} ${DAYS[x]}, what day ${vb(b[1])} ${b[0]}?`,
        w: `If ${a[0]} ${vb(a[1])} ${DAYS[x]}, today is ${DAYS[today]}, so ${b[0]} ${vb(b[1])} ${DAYS[ans]}.`,
        h: 'Work out what day it is today first, then count from there.',
      },
      DAYS[ans],
      [DAYS[(ans + 1) % 7], DAYS[(ans + 6) % 7], DAYS[today], DAYS[x], DAYS[(ans + 2) % 7]],
      4,
    );
  }
  const k = L === 2 ? pk([1, 2]) : pk([0, 3]),
    gA = R(2),
    gB = R(2),
    A = pk(gA ? NM : NF),
    B = pk((gB ? NM : NF).filter((x) => x !== A)),
    C = pk(NF.concat(NM).filter((x) => x !== A && x !== B)),
    D = pk(NM.filter((x) => x !== A && x !== B && x !== C)),
    hh = 'Sketch a small family tree, adding one statement at a time.';
  if (k === 0) {
    const C2 = pk(NF.filter((x) => x !== A && x !== B)),
      an = gA ? 'Grandson' : 'Granddaughter';
    return mk(
      'Logic',
      {
        p: `${A} is ${B}’s ${gA ? 'brother' : 'sister'}. ${C2} is ${B}’s mother. ${D} is ${C2}’s father. How is ${A} related to ${D}?`,
        w: `${C2} is ${A}’s mother too, so her father ${D} is ${A}’s grandfather. That makes ${A} his ${lc(an)}.`,
        h: hh,
      },
      an,
      gA ? ['Son', 'Nephew', 'Cousin'] : ['Daughter', 'Niece', 'Cousin'],
      4,
    );
  }
  if (k === 1) {
    const an = gB ? 'Uncle' : 'Aunt';
    return mk(
      'Logic',
      {
        p: `${A}’s mother is ${B}’s sister. What is ${B} to ${A}?`,
        w: `${B} is the ${gB ? 'brother' : 'sister'} of ${A}’s mother, which makes ${gB ? 'him' : 'her'} ${A}’s ${lc(an)}.`,
        h: hh,
      },
      an,
      gB ? ['Cousin', 'Grandfather', 'Brother'] : ['Cousin', 'Grandmother', 'Sister'],
      4,
    );
  }
  if (k === 2) {
    const an = gA ? 'Grandson' : 'Granddaughter';
    return mk(
      'Logic',
      {
        p: `${A} is ${B}’s ${gA ? 'son' : 'daughter'}. ${B} is ${C}’s ${gB ? 'son' : 'daughter'}. What is ${A} to ${C}?`,
        w: `${A}’s parent ${B} is ${C}’s child, so ${A} is ${C}’s ${lc(an)}.`,
        h: hh,
      },
      an,
      gA ? ['Son', 'Nephew', 'Brother'] : ['Daughter', 'Niece', 'Sister'],
      4,
    );
  }
  const Bm = pk(NM.filter((x) => x !== A));
  return mk(
    'Logic',
    {
      p: `${A}’s father has one brother, ${Bm}. ${Bm} has one child, ${C}. What is ${C} to ${A}?`,
      w: `${C}’s father ${Bm} and ${A}’s father are brothers, so ${A} and ${C} are cousins.`,
      h: hh,
    },
    'Cousin',
    ['Sibling', 'Nephew or niece', 'Uncle or aunt'],
    4,
  );
}
