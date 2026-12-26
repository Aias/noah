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
  /** The round of the rule at each place in a letter group. */
  private rules = new Map<string, number[]>();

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
        const scores = new Map<string, number[]>();
        for (const { word, divisions, rounds } of words)
          for (const [from, letters] of letterGroups(word, length).entries()) {
            const score = scores.get(letters) ?? Array<number>(length + 1).fill(0);
            scores.set(letters, score);
            for (let place = 0; place <= length; place++) {
              const at = from + place - 1;
              if (at < 1 || at >= word.length || (rounds[at] % 2 === 1) === allows) continue;
              score[place] += divisions.has(at) === allows ? 1 : -wrongCounts;
            }
          }
        for (const [letters, score] of scores) {
          if (!score.some((points) => points >= fewest)) {
            scores.delete(letters);
            continue;
          }
          const rule = this.rules.get(letters) ?? Array<number>(length + 1).fill(0);
          this.rules.set(letters, rule);
          for (const [place, points] of score.entries()) if (points >= fewest) rule[place] = round;
        }
        for (const { word, rounds } of words)
          for (const [from, letters] of letterGroups(word, length).entries())
            for (const [place, points] of scores.get(letters)?.entries() ?? [])
              if (points >= fewest) rounds[from + place - 1] = round;
      }
    }
  }

  divide(word: string): number[] {
    const rounds = Array<number>(word.length).fill(0);
    for (let length = ROUNDS[0].shortest; length <= LONGEST; length++)
      for (const [from, letters] of letterGroups(word, length).entries())
        for (const [place, round] of this.rules.get(letters)?.entries() ?? [])
          if (round > (rounds[from + place - 1] ?? round)) rounds[from + place - 1] = round;
    const divisions = rounds.flatMap((round, at) => (at > 0 && round % 2 === 1 ? at : []));
    return divisions.filter((at) => !divisions.includes(at - 1) && !divisions.includes(at + 1));
  }
}

/** The letter groups of a length in a word, whose ends are marked with periods. */
function letterGroups(word: string, length: number): string[] {
  const marked = `.${word}.`;
  return Array.from({ length: Math.max(0, marked.length - length + 1) }, (_, from) =>
    marked.slice(from, from + length)
  );
}
