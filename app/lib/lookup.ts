import { porterStem } from './stemmer';
import type { SearchResult } from './types';

export function normalizeLookup(value: string): string {
  return value
    .normalize('NFC')
    .trim()
    .replace(/[‘’]/g, "'")
    .replace(/\{\d+\}$/, '')
    .toLowerCase();
}

export function rankHeadwords(
  query: string,
  headwords: ReadonlyArray<string>,
  limit: number
): Array<string> {
  const maxEdits = query.length < 3 ? 0 : query.length < 6 ? 1 : 2;
  const stride = query.length + maxEdits + 1;
  const cells = new Int32Array((query.length + 1) * stride);
  for (let j = 0; j < stride; j++) cells[j] = j;
  for (let i = 0; i <= query.length; i++) cells[i * stride] = i;
  const matches: Array<{ headword: string; prefixEdits: number; edits: number }> = [];
  scan: for (const headword of headwords) {
    const width = Math.min(headword.length, stride - 1);
    for (let i = 1; i <= query.length; i++) {
      let rowMin = i;
      for (let j = 1; j <= width; j++) {
        const at = i * stride + j;
        cells[at] = Math.min(
          cells[at - stride] + 1,
          cells[at - 1] + 1,
          cells[at - stride - 1] + (query[i - 1] === headword[j - 1] ? 0 : 1),
          i > 1 && j > 1 && query[i - 1] === headword[j - 2] && query[i - 2] === headword[j - 1]
            ? cells[at - 2 * stride - 2] + 1
            : Infinity
        );
        rowMin = Math.min(rowMin, cells[at]);
      }
      if (rowMin > maxEdits) continue scan;
    }
    const lastRow = cells.subarray(query.length * stride, query.length * stride + width + 1);
    matches.push({
      headword,
      prefixEdits: Math.min(...lastRow),
      edits: width === headword.length ? lastRow[width] : maxEdits + 1,
    });
  }
  return matches
    .sort(
      (a, b) =>
        a.prefixEdits - b.prefixEdits || a.edits - b.edits || (a.headword < b.headword ? -1 : 1)
    )
    .slice(0, limit)
    .map(({ headword }) => headword);
}

/** The most entries that a search finds. */
const LONGEST_LIST = 20;

/** Names that a word in the text may stand under: itself, then its stem, so that plurals and tenses find their headword. */
function closestNames(word: string): string[] {
  const name = normalizeLookup(word);
  const stem = porterStem(name);
  const stems = [
    stem,
    `${stem}e`, // Porter strips silent -e (besiege → besieg, derive → deriv)
    stem.replace(/i$/, 'y'), // Porter converts -y → -i (fly → fli, apply → appli)
  ];
  return [name, ...(stem === name ? [] : stems)].flatMap((candidate) => [
    candidate,
    candidate
      .normalize('NFD')
      .replace(/\u0308/g, '')
      .normalize('NFC'),
  ]);
}

/** Finds entries by the names in the list that `scripts/word-list.ts` writes. */
export class WordList {
  private headwords: string[] = [];
  /** The entry for each name. */
  readonly entries = new Map<string, SearchResult>();
  readonly bySlug = new Map<string, SearchResult>();

  constructor(list: string) {
    for (const line of list.split('\n')) {
      const [key, slug, partsOfSpeech, ...names] = line.split('\t');
      const entry = { key, slug, partsOfSpeech: partsOfSpeech.split('|') };
      this.bySlug.set(slug, entry);
      const headword = normalizeLookup(key);
      this.headwords.push(headword);
      for (const name of [headword, ...names]) this.entries.set(name, entry);
    }
  }

  /** Ranks the entries that a reader may be typing. */
  search(text: string): SearchResult[] {
    return rankHeadwords(normalizeLookup(text), this.headwords, LONGEST_LIST).flatMap(
      (name) => this.entries.get(name) ?? []
    );
  }

  /** Finds the one entry for a word in the text. */
  lookUp(text: string): SearchResult | undefined {
    const name = closestNames(text).find((name) => this.entries.has(name));
    return name === undefined ? undefined : this.entries.get(name);
  }
}
