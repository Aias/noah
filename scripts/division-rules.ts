/** Rounds of learning: lengths of the letter groups, and how well a group must do to become a rule. */
const ROUNDS = [
  { shortest: 2, longest: 5, wrongCounts: 8, fewest: 5 },
  { shortest: 2, longest: 6, wrongCounts: 1, fewest: 1 },
  { shortest: 3, longest: 7, wrongCounts: 8, fewest: 3 },
  { shortest: 3, longest: 8, wrongCounts: 1, fewest: 1 },
];
const LONGEST = 8;

/**
 * Rules for dividing a word at letter groups, learned from words whose divisions are known. This is
 * Liang's method, which TeX uses: rules of odd rounds allow a division, those of even rounds forbid
 * it, and the latest round that matches decides.
 */
export class DivisionRules {
  /** Round of each rule. A rule is a letter group and the place in it, as `place:letters`. */
  private rules = new Map<string, number>();

  constructor(known: ReadonlyMap<string, ReadonlyArray<number>>) {
    const words = [...known].map(([word, divisions]) => ({
      word,
      divisions: new Set(divisions),
      rounds: new Uint8Array(word.length),
    }));
    for (const [index, { shortest, longest, wrongCounts, fewest }] of ROUNDS.entries()) {
      const round = index + 1;
      const allows = round % 2 === 1;
      for (let length = shortest; length <= longest; length++) {
        const scores = new Map<string, { right: number; wrong: number }>();
        for (const { word, divisions, rounds } of words)
          for (let at = 1; at < word.length; at++) {
            if ((rounds[at] % 2 === 1) === allows) continue;
            for (const rule of rulesAt(word, at, length)) {
              const score = scores.get(rule) ?? { right: 0, wrong: 0 };
              if (divisions.has(at) === allows) score.right++;
              else score.wrong++;
              scores.set(rule, score);
            }
          }
        const learned = new Set<string>();
        for (const [rule, { right, wrong }] of scores)
          if (right - wrongCounts * wrong >= fewest) {
            learned.add(rule);
            this.rules.set(rule, round);
          }
        for (const { word, rounds } of words)
          for (let at = 1; at < word.length; at++)
            if (rulesAt(word, at, length).some((rule) => learned.has(rule))) rounds[at] = round;
      }
    }
  }

  divide(word: string): number[] {
    const divisions: number[] = [];
    for (let at = 1; at < word.length; at++) {
      let round = 0;
      for (let length = ROUNDS[0].shortest; length <= LONGEST; length++)
        for (const rule of rulesAt(word, at, length))
          round = Math.max(round, this.rules.get(rule) ?? 0);
      if (round % 2 === 1) divisions.push(at);
    }
    return divisions.filter((at) => !divisions.includes(at - 1) && !divisions.includes(at + 1));
  }
}

/** The letter groups of a length around a place in a word, whose ends are marked with periods. */
function rulesAt(word: string, at: number, length: number): string[] {
  const marked = `.${word}.`;
  const rules: string[] = [];
  for (let from = Math.max(0, at + 1 - length); from <= at + 1; from++)
    if (from + length <= marked.length)
      rules.push(`${at + 1 - from}:${marked.slice(from, from + length)}`);
  return rules;
}
