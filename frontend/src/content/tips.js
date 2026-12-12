// Coaching shown after each test and beside every practice drill: a one-line description
// of what each area measures and practical strategies for getting better at it.

export const TIPS = {
  Pattern: {
    m: 'Pattern questions test how well you spot visual rules: counts, shapes, fills, positions, turns and overlays.',
    t: [
      'Check one feature at a time: number, shape, fill, size, position, then rotation.',
      'Look across the rows first, then down the columns. The right rule works for every row, not just the last one.',
      'For overlay puzzles, test three rules: everything combined, only what both boxes share, or shared parts cancelling out.',
      'If two things change at once, solve each separately, then find the option that matches both.',
      'For moving pieces, write down where each one is in every box and look for the step size.',
    ],
  },
  Spatial: {
    m: 'Spatial questions test how well you can turn, flip, fold and count shapes in your head.',
    t: [
      'Pick one distinctive feature, such as a stub or a corner, and track where it goes as the shape turns.',
      'Turning keeps a shape’s handedness; a mirror image swaps it.',
      'For cube nets, a 2 × 2 block or a straight run of five squares can never fold.',
      'For paper folding, unfold one step at a time. Every fold line works like a mirror for the holes.',
      'For cube stacks, count column by column. Tall columns hide cubes underneath.',
    ],
  },
  Sequences: {
    m: 'Sequence questions test number sense and how fast you can find a hidden rule.',
    t: [
      'Write the gaps between terms. If they aren’t constant, take the gaps of the gaps.',
      'If the numbers grow fast, try multiplying: a fixed ratio, or doubling plus or minus a little.',
      'Check odd and even positions separately for two series taking turns.',
      'Learn squares to 15², cubes to 6³ and primes to 50 so you recognise them on sight.',
      'Turn letters into numbers (A = 1 … Z = 26) and solve them as a number sequence.',
    ],
  },
  Verbal: {
    m: 'Verbal questions test vocabulary and how precisely you see the relationship between words.',
    t: [
      'Say the link as a sentence, such as “a ___ is a group of ___”, then test every option in it.',
      'For odd-one-out, name the category four of them share. The fifth is your answer.',
      'Watch for near misses: an option can be related without matching the exact relationship.',
      'Build vocabulary by reading widely and looking up words you would normally skip.',
    ],
  },
  Logic: {
    m: 'Logic questions test careful reasoning, and many have a tempting fast answer that is wrong.',
    t: [
      'Use only what the statements say, not what you know about the real world.',
      'Draw it: a line for rankings, overlapping circles for “all”, “some” and “no”.',
      '“If A then B” doesn’t mean “if B then A”. Seeing B tells you nothing certain about A.',
      'For codes, work out the rule on the first word letter by letter before touching the second.',
      'For day puzzles, find today first, then count from there.',
    ],
  },
  Math: {
    m: 'Math questions test reasoning with numbers in everyday problems, often with a tempting quick answer that is wrong.',
    t: [
      'Write down what you know before calculating anything.',
      'For rates, find the amount per one unit first: per hour, per machine or per person.',
      'For percentages, try it with $100 to see what really happens.',
      'Watch for traps like “costs $1 more than”, which is not the same as costing $1.',
      'Check your answer by putting it back into the question.',
    ],
  },
  Memory: {
    m: 'Memory questions test working memory: holding a few things in mind for a short time and using them.',
    t: [
      'Chunk it: remember 7 3 9 1 5 2 as 73, 91, 52.',
      'Say things to yourself as you look: “circle, star, square”.',
      'For grids, look for the shape the lit squares make instead of single squares.',
      'For backwards questions, split the digits into chunks first, then reverse each chunk.',
      'Practise little and often. Working memory improves with regular use.',
    ],
  },
};
