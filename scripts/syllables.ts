import type { DictionaryEntry } from '../app/lib/types';
import { DivisionRules } from './division-rules';

const FEWEST_BEFORE = 2;
const FEWEST_AFTER = 3;
/** Endings of forms that have no entry, and whether a word may be divided before them. */
const ENDINGS = [
  ['’s', false],
  ["'s", false],
  ['s', false],
  ['es', false],
  ['d', false],
  ['ed', false],
  ['ing', true],
  ['ly', true],
  ['ness', true],
] as const;
const UNMARKED_WORD = /^[a-zæœàâäçèéêëîïñôöùûü]{5,}$/;

/** Divides words at the syllables that the dictionary marks in its headwords, or by their rules. */
export class Syllables {
  private breaks = new Map<string, number[]>();
  /** Foreign words that may be spelled like the plural of an English one, as "co′mes" and "ta′les". */
  private foreign = new Set<string>();
  private rules?: DivisionRules;

  add(entry: DictionaryEntry): void {
    const spellings = new Set(entry.key.toLowerCase().split(/[\s/,]+/));
    for (const { header } of entry.homographs)
      for (const part of header) {
        if (part.kind !== 'headword') continue;
        for (const marked of part.text
          .toLowerCase()
          .replace(/‖/g, '')
          .split(/[\s,]+/)) {
          const pieces = marked.split(/[-′ˊ]+/).filter(Boolean);
          const word = pieces.join('');
          if (!spellings.has(word) || this.breaks.has(word)) continue;
          if (part.text.includes('‖') && word.endsWith('es')) this.foreign.add(word);
          let at = 0;
          this.breaks.set(
            word,
            pieces.slice(0, -1).map((piece) => (at += piece.length))
          );
        }
      }
  }

  private find(word: string): number[] {
    const known = this.breaks.get(word);
    if (known && !this.foreign.has(word)) return known;
    for (const [ending, divides] of ENDINGS) {
      if (!word.endsWith(ending)) continue;
      const stem = word.slice(0, -ending.length);
      const breaks = this.breaks.get(stem) ?? this.breaks.get(`${stem}e`);
      if (breaks) return divides ? [...breaks, stem.length] : breaks;
    }
    if (known) return known;
    if (!UNMARKED_WORD.test(word)) return [];
    this.rules ??= new DivisionRules(this.breaks);
    return this.rules.divide(word);
  }

  /** The text with `mark` wherever one of its words may be divided. */
  mark(text: string, mark: string): string {
    return text.replace(/[\p{L}\p{M}]+(?:['’]s)?/gu, (word) => {
      let marked = '';
      let from = 0;
      for (const at of this.find(word.toLowerCase())) {
        if (at < FEWEST_BEFORE || word.length - at < FEWEST_AFTER || at <= from) continue;
        marked += word.slice(from, at) + mark;
        from = at;
      }
      return marked + word.slice(from);
    });
  }
}
