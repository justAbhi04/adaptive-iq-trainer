// Verbal area: analogies, synonyms, opposites, odd-one-out and compound words.
// Word lists carry a difficulty level (1-3) that genVerbal matches to the requested level.

import { R, pk, shuf, pickN, mk, cap, lc, art } from '../lib/random.js';

export const REL = [
  {
    lv: 1,
    f: (a, b) => `a young ${a} is called ${art(b)} ${b}`,
    p: [
      ['cow', 'calf'],
      ['horse', 'foal'],
      ['dog', 'puppy'],
      ['cat', 'kitten'],
      ['sheep', 'lamb'],
      ['deer', 'fawn'],
      ['kangaroo', 'joey'],
      ['swan', 'cygnet'],
      ['frog', 'tadpole'],
      ['bear', 'cub'],
      ['goat', 'kid'],
    ],
  },
  {
    lv: 1,
    f: (a, b) => `${art(a)} ${a} lives in ${art(b)} ${b}`,
    p: [
      ['bird', 'nest'],
      ['bear', 'den'],
      ['spider', 'web'],
      ['horse', 'stable'],
      ['pig', 'sty'],
      ['dog', 'kennel'],
      ['rabbit', 'burrow'],
    ],
  },
  {
    lv: 1,
    f: (a, b) => `${art(a)} ${a} is part of ${art(b)} ${b}`,
    p: [
      ['petal', 'flower'],
      ['page', 'book'],
      ['branch', 'tree'],
      ['finger', 'hand'],
      ['brick', 'wall'],
      ['key', 'keyboard'],
      ['spoke', 'wheel'],
    ],
  },
  {
    lv: 2,
    f: (a, b, pl) => `a group of ${pl} is called ${art(b)} ${b}`,
    p: [
      ['bird', 'flock', 'birds'],
      ['wolf', 'pack', 'wolves'],
      ['fish', 'school', 'fish'],
      ['lion', 'pride', 'lions'],
      ['cow', 'herd', 'cows'],
    ],
  },
  {
    lv: 2,
    f: (a, b) => `${art(a)} ${a} works with ${art(b)} ${b}`,
    p: [
      ['writer', 'pen'],
      ['surgeon', 'scalpel'],
      ['painter', 'brush'],
      ['photographer', 'camera'],
      ['astronomer', 'telescope'],
      ['tailor', 'needle'],
      ['carpenter', 'saw'],
    ],
  },
  {
    lv: 2,
    f: (a, b) => `${art(a)} ${a} measures ${b}`,
    p: [
      ['thermometer', 'temperature'],
      ['odometer', 'distance'],
      ['scale', 'weight'],
      ['clock', 'time'],
      ['speedometer', 'speed'],
      ['barometer', 'air pressure'],
    ],
  },
];

export const SYN = [
  ['meticulous', 'Thorough', ['Hasty', 'Generous', 'Noisy'], 2],
  ['obsolete', 'Outdated', ['Broken', 'Expensive', 'Secret'], 2],
  ['candid', 'Frank', ['Careful', 'Sweet', 'Hidden'], 2],
  ['reluctant', 'Unwilling', ['Eager', 'Tired', 'Curious'], 1],
  ['gregarious', 'Sociable', ['Greedy', 'Quiet', 'Serious'], 3],
  ['lucid', 'Clear', ['Lucky', 'Bright-coloured', 'Sleepy'], 3],
  ['frugal', 'Thrifty', ['Fruity', 'Wasteful', 'Fragile'], 2],
  ['abundant', 'Plentiful', ['Absent', 'Sudden', 'Scarce'], 1],
  ['tranquil', 'Calm', ['Clever', 'Busy', 'Strange'], 1],
  ['diligent', 'Hardworking', ['Delicate', 'Lazy', 'Polite'], 2],
  ['ambiguous', 'Unclear', ['Ambitious', 'Certain', 'Hostile'], 2],
  ['fragile', 'Delicate', ['Sturdy', 'Heavy', 'Rare'], 1],
  ['arduous', 'Difficult', ['Eager', 'Simple', 'Ancient'], 3],
  ['benign', 'Harmless', ['Dangerous', 'Friendly-looking', 'Bent'], 3],
  ['prudent', 'Sensible', ['Proud', 'Reckless', 'Prompt'], 3],
  ['futile', 'Pointless', ['Fertile', 'Useful', 'Fast'], 2],
  ['ominous', 'Threatening', ['Enormous', 'Hopeful', 'Silent'], 2],
  ['eloquent', 'Articulate', ['Elegant', 'Mumbling', 'Loud'], 3],
];

export const ANT = [
  ['ephemeral', 'Enduring', ['Fleeting', 'Ethereal', 'Brief'], 3],
  ['scarce', 'Plentiful', ['Rare', 'Small', 'Costly'], 1],
  ['benevolent', 'Malevolent', ['Generous', 'Gentle', 'Idle'], 3],
  ['verbose', 'Concise', ['Wordy', 'Loud', 'Clever'], 3],
  ['timid', 'Bold', ['Shy', 'Quiet', 'Gentle'], 1],
  ['frugal', 'Wasteful', ['Thrifty', 'Careful', 'Poor'], 2],
  ['transparent', 'Opaque', ['Clear', 'Glassy', 'Thin'], 2],
  ['arrogant', 'Humble', ['Proud', 'Rude', 'Loud'], 2],
  ['optimistic', 'Pessimistic', ['Hopeful', 'Cheerful', 'Realistic'], 2],
  ['expand', 'Contract', ['Grow', 'Extend', 'Swell'], 1],
  ['ancient', 'Modern', ['Old', 'Historic', 'Dusty'], 1],
  ['lethargic', 'Energetic', ['Sleepy', 'Slow', 'Heavy'], 3],
  ['hostile', 'Friendly', ['Angry', 'Aggressive', 'Cold'], 1],
  ['rigid', 'Flexible', ['Stiff', 'Firm', 'Solid'], 2],
  ['conceal', 'Reveal', ['Hide', 'Cover', 'Bury'], 1],
  ['generous', 'Stingy', ['Kind', 'Giving', 'Rich'], 1],
  ['praise', 'Criticize', ['Admire', 'Applaud', 'Thank'], 2],
];

export const ODD = [
  {
    lv: 1,
    n: 'trees',
    i: ['oak', 'maple', 'birch', 'pine', 'cedar', 'willow'],
    x: [
      ['tulip', 'a flower'],
      ['daisy', 'a flower'],
      ['lily', 'a flower'],
    ],
  },
  {
    lv: 1,
    n: 'string instruments',
    i: ['violin', 'cello', 'harp', 'guitar', 'viola', 'banjo'],
    x: [
      ['flute', 'a wind instrument'],
      ['clarinet', 'a wind instrument'],
      ['oboe', 'a wind instrument'],
    ],
  },
  {
    lv: 1,
    n: 'units of length',
    i: ['inch', 'metre', 'mile', 'foot', 'yard', 'kilometre'],
    x: [
      ['kilogram', 'a unit of mass'],
      ['litre', 'a unit of volume'],
      ['hour', 'a unit of time'],
    ],
  },
  {
    lv: 1,
    n: 'shapes with straight sides',
    i: ['square', 'triangle', 'pentagon', 'hexagon', 'rectangle', 'octagon'],
    x: [
      ['circle', 'a shape with no straight sides'],
      ['oval', 'a shape with no straight sides'],
    ],
  },
  {
    lv: 2,
    n: 'birds',
    i: ['eagle', 'sparrow', 'penguin', 'ostrich', 'owl', 'robin'],
    x: [
      ['bat', 'a mammal'],
      ['butterfly', 'an insect'],
    ],
  },
  {
    lv: 2,
    n: 'planets',
    i: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Neptune'],
    x: [
      ['the Sun', 'a star'],
      ['the Moon', 'a moon, not a planet'],
    ],
  },
  {
    lv: 2,
    n: 'continents',
    i: ['Africa', 'Asia', 'Europe', 'Antarctica', 'South America', 'North America'],
    x: [['Greenland', 'an island, not a continent']],
  },
  {
    lv: 3,
    n: 'fish',
    i: ['salmon', 'trout', 'cod', 'tuna', 'halibut', 'carp'],
    x: [
      ['whale', 'a mammal'],
      ['dolphin', 'a mammal'],
      ['seal', 'a mammal'],
    ],
  },
  {
    lv: 3,
    n: 'pure metals (elements)',
    i: ['copper', 'iron', 'zinc', 'silver', 'gold', 'tin'],
    x: [
      ['bronze', 'an alloy, a mix of metals'],
      ['steel', 'an alloy, a mix of iron and carbon'],
      ['brass', 'an alloy, a mix of metals'],
    ],
  },
  {
    lv: 3,
    n: 'national capitals',
    i: ['Ottawa', 'Paris', 'Madrid', 'Rome', 'Lisbon', 'Tokyo', 'Berlin'],
    x: [
      ['Toronto', 'not a national capital'],
      ['Barcelona', 'not a national capital'],
      ['Sydney', 'not a national capital'],
    ],
  },
];

export const COMP = [
  ['butter', ['fly', 'cup', 'milk']],
  ['fire', ['fly', 'place', 'work']],
  ['sun', ['flower', 'light', 'rise'], ['moon']],
  ['rain', ['bow', 'coat', 'drop']],
  ['snow', ['ball', 'flake', 'man']],
  ['book', ['case', 'mark', 'shelf']],
  ['foot', ['ball', 'print', 'step']],
  ['head', ['ache', 'line', 'phone']],
  ['water', ['fall', 'melon', 'proof']],
  ['key', ['board', 'hole', 'note'], ['foot']],
  ['star', ['fish', 'light', 'dust'], ['moon']],
  ['air', ['port', 'line', 'plane']],
  ['hand', ['bag', 'shake', 'writing']],
  ['moon', ['beam', 'walk', 'shine']],
];

export function genVerbal(L) {
  const t = pk(
    [
      [0, 1, 2, 3],
      [0, 1, 2, 3, 4],
      [1, 2, 3, 4],
    ][L - 1],
  );
  if (t === 0) {
    const rl = pk(REL.filter((r) => r.lv === Math.min(L, 2))),
      [p1, p2] = pickN(rl.p, 2),
      [a, b, pa] = p1,
      [c, d, pc] = p2;
    return mk(
      'Verbal',
      {
        p: `${cap(a)} is to ${b} as ${c} is to…`,
        w: `${cap(rl.f(a, b, pa))}, and ${rl.f(c, d, pc)}.`,
        h: 'Say how the first pair is linked in one short sentence, then use the same sentence for the third word.',
      },
      cap(d),
      [cap(b)].concat(shuf(rl.p.filter((q) => q !== p1 && q !== p2).map((q) => cap(q[1])))),
      4,
    );
  }
  if (t === 1) {
    const [wd, a, ds] = pk(SYN.filter((x) => x[3] === L));
    return mk(
      'Verbal',
      {
        p: `Which word is closest in meaning to ${wd}?`,
        w: `${cap(wd)} means much the same as ${lc(a)}.`,
        h: `Use “${wd}” in a sentence, then swap in each option. Which keeps the meaning?`,
      },
      a,
      ds,
      4,
    );
  }
  if (t === 2) {
    const [wd, a, ds] = pk(ANT.filter((x) => x[3] === L));
    return mk(
      'Verbal',
      {
        p: `Which word means the opposite of ${wd}?`,
        w: `${cap(wd)} and ${lc(a)} are opposites. The other options are related words or near-synonyms of ${wd}.`,
        h: 'Some options mean nearly the same as the word. Cross those out first.',
      },
      a,
      ds,
      4,
    );
  }
  if (t === 3) {
    const s = pk(ODD.filter((x) => x.lv === L)),
      four = pickN(s.i, 4),
      [x, why] = pk(s.x);
    return mk(
      'Verbal',
      {
        p: 'Which one does not belong?',
        w: `${four
          .map(cap)
          .join(', ')
          .replace(/, ([^,]*)$/, ' and $1')} are ${s.n}. ${cap(x)} is ${why}.`,
        h: 'Find a category that fits four of the five exactly. Watch for one that only looks like it belongs.',
      },
      cap(x),
      four.map(cap),
      5,
    );
  }
  const [hd, ws, ex = []] = pk(COMP),
    dis = shuf(COMP.map((c) => c[0]).filter((x) => x !== hd && !ex.includes(x))).slice(0, 3);
  return mk(
    'Verbal',
    {
      p: `Which word can go in front of ${ws[0]}, ${ws[1]} and ${ws[2]} to make three new words?`,
      w: `${cap(hd)}${ws[0]}, ${hd}${ws[1]} and ${hd}${ws[2]}. None of the other options works with all three.`,
      h: `Try each option in front of “${ws[0]}” first, then test the ones that work on the other two words.`,
    },
    cap(hd),
    dis.map(cap),
    4,
  );
}
