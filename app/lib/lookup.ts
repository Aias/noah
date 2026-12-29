import { headwordId } from '~/(dictionary)/format';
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

/** A headword that a reader may be typing. */
export interface Headword {
  name: string;
  /** The logarithm of the number of entries that use the word. */
  commonness: number;
}

interface NearHeadword extends Headword {
  mistakes: number;
  /** Lower for a likelier headword. */
  score: number;
}

const DOUBLED = 0.5;
const VOWEL = 0.6;
const SWAPPED = 0.7;
/** What it costs to begin with another letter. */
const FIRST = 0.3;
/** What it costs to be only the start of the headword. */
const UNFINISHED = 0.45;
/** What twice as many entries that use the headword make up for. */
const COMMON = 0.08;

const mostMistakes = (length: number) => (length < 3 ? 0 : length < 5 ? 1 : length < 9 ? 2 : 3);

/** Finds the headwords that a text is nearly spelled like, or nearly starts, the likeliest first. */
export function findNear(text: string, headwords: ReadonlyArray<Headword>): NearHeadword[] {
  const most = mostMistakes(text.length);
  const stride = text.length + 1;
  const longest = text.length + 2 * most;
  const isVowel = Array.from(text, (letter) => 'aeiouy'.includes(letter));
  // Each row has the costs of turning the starts of the text into the start of a headword.
  const costs = Float64Array.from({ length: stride * (longest + 1) }, (_, at) => at % stride);
  /** The least cost of the whole text, for the start of a headword up to each letter. */
  const least = new Float64Array(longest + 1).fill(text.length);
  const found: NearHeadword[] = [];
  let previous = '';
  let rows = 0;
  let isFar = false;
  for (const headword of headwords) {
    const { name, commonness } = headword;
    let same = 0;
    while (same < rows && name[same] === previous[same]) same++;
    if (isFar && same === rows) continue;
    previous = name;
    rows = same;
    isFar = false;
    while (!isFar && rows < Math.min(name.length, longest)) {
      const letter = name[rows];
      const before = name[rows - 1];
      const above = rows * stride;
      const row = above + stride;
      const extra = letter === before ? DOUBLED : 1;
      const other = 'aeiouy'.includes(letter) ? VOWEL : 1;
      costs[row] = ++rows;
      let lowest = rows;
      for (let i = 1; i < stride; i++) {
        const typed = text[i - 1];
        const isSwapped = i > 1 && typed === before && text[i - 2] === letter;
        const cost = Math.min(
          costs[row + i - 1] + (typed === text[i - 2] ? DOUBLED : 1),
          costs[above + i] + extra,
          costs[above + i - 1] + (typed === letter ? 0 : isVowel[i - 1] ? other : 1),
          isSwapped ? costs[above - stride + i - 2] + SWAPPED : Infinity
        );
        costs[row + i] = cost;
        lowest = Math.min(lowest, cost);
      }
      least[rows] = Math.min(least[rows - 1], costs[row + text.length]);
      isFar = lowest > most;
    }
    if (least[rows] > most) continue;
    const isWhole = !isFar && rows === name.length;
    const mistakes =
      Math.min(least[rows] + UNFINISHED, isWhole ? costs[rows * stride + text.length] : Infinity) +
      (name[0] === text[0] ? 0 : FIRST);
    const score = name === text ? -Infinity : mistakes - COMMON * commonness;
    found.push({ ...headword, mistakes, score });
  }
  return found.sort((a, b) => a.score - b.score || (a.name < b.name ? -1 : 1));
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
  private headwords: Headword[] = [];
  /** The entry for each name. */
  readonly entries = new Map<string, SearchResult>();
  readonly bySlug = new Map<string, SearchResult>();
  /** The headwords of every entry in the order of the list, by whose numbers the index of the text knows them. */
  readonly numbered: Array<{ slug: string; key: string; partOfSpeech: string }> = [];

  constructor(list: string) {
    for (const line of list.split('\n')) {
      const [key, written, partsOfSpeech, commonness, ...names] = line.split('\t');
      const slug = written || key.toLowerCase().replaceAll(' ', '_');
      const entry = { key, slug, partsOfSpeech: partsOfSpeech.split('|') };
      for (const [place, partOfSpeech] of entry.partsOfSpeech.entries())
        this.numbered.push({ slug: headwordId(slug, place), key, partOfSpeech });
      this.bySlug.set(slug, entry);
      const headword = normalizeLookup(key);
      this.headwords.push({ name: headword, commonness: Number(commonness) });
      for (const name of [headword, ...names]) this.entries.set(name, entry);
    }
  }

  /** The words that a text may be a mistake for, or the start of. */
  near(text: string): ReturnType<typeof findNear> {
    return findNear(normalizeLookup(text), this.headwords);
  }

  /** Ranks the entries that a reader may be typing. */
  search(text: string): SearchResult[] {
    return this.near(text)
      .slice(0, LONGEST_LIST)
      .flatMap(({ name }) => this.entries.get(name) ?? []);
  }

  /** Finds the one entry for a word in the text. */
  lookUp(text: string): SearchResult | undefined {
    const name = closestNames(text).find((name) => this.entries.has(name));
    return name === undefined ? undefined : this.entries.get(name);
  }
}
