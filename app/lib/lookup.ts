import { headwordId } from '~/(dictionary)/format';
import { porterStem } from './stemmer';
import { isExact, lettersOf, piecesOf, wordsIn } from './text-index';
import type { FoundEntry, SearchResult } from './types';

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
  /** Its letters. */
  name: string;
  /** The logarithm of the number of entries that use the word. */
  commonness: number;
}

interface Nearness {
  mistakes: number;
  /** Lower for a likelier headword. */
  score: number;
}

const DOUBLED = 0.5;
const VOWEL = 0.6;
const SWAPPED = 0.7;
/** What it costs to begin with another letter. */
const FIRST = 0.3;
/** What it costs to be only the start of the headword, or a form of it. */
const UNFINISHED = 0.45;
/** What twice as many entries that use the headword make up for. */
const COMMON = 0.08;

const mostMistakes = (length: number) => (length < 3 ? 0 : length < 5 ? 1 : length < 9 ? 2 : 3);

/** Finds the headwords that a text is a form of, is nearly spelled like, or nearly starts, the likeliest first. */
export function findNear<Word extends Headword>(
  text: string,
  headwords: ReadonlyArray<Word>,
  form?: string
): Array<Word & Nearness> {
  const most = mostMistakes(text.length);
  const stride = text.length + 1;
  const longest = text.length + 2 * most;
  const isVowel = Array.from(text, (letter) => 'aeiouy'.includes(letter));
  // Each row has the costs of turning the starts of the text into the start of a headword.
  const costs = Float64Array.from({ length: stride * (longest + 1) }, (_, at) => at % stride);
  /** The least cost of the whole text, for the start of a headword up to each letter. */
  const least = new Float64Array(longest + 1).fill(text.length);
  const found: Array<Word & Nearness> = [];
  let previous = '';
  let rows = 0;
  let isFar = false;
  for (const headword of headwords) {
    const { name, commonness } = headword;
    let same = 0;
    while (same < rows && name[same] === previous[same]) same++;
    const isForm = name === form;
    if (isFar && same === rows && !isForm) continue;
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
    if (least[rows] > most && !isForm) continue;
    const isWhole = !isFar && rows === name.length;
    const whole = isWhole ? costs[rows * stride + text.length] : Infinity;
    const first = name[0] === text[0] ? 0 : FIRST;
    const mistakes = isForm ? UNFINISHED : Math.min(least[rows] + UNFINISHED, whole) + first;
    const score = name === text ? -Infinity : mistakes - COMMON * commonness;
    found.push({ ...headword, mistakes, score });
  }
  return found.sort((a, b) => a.score - b.score || (a.name < b.name ? -1 : 1));
}

/** The most entries that a search finds. */
const LONGEST_LIST = 20;

/** What a word may be without the ending of a plural or a tense, the likeliest first. */
function withoutEnding(word: string): string[] {
  if (word.length < 4) return [];
  const plurals = [/(?<=ss|[cs]h|[xz])es$/, /s$/, /es$/].map((ending) => word.replace(ending, ''));
  if (!/(?:ies|ed|ing)$/.test(word)) return plurals;
  const stem = porterStem(word);
  // Porter's stems leave out a silent -e and write -y as -i.
  return [...plurals, stem, `${stem}e`, stem.replace(/i$/, 'y')];
}

/** Finds entries by the names in the list that `scripts/word-list.ts` writes. */
export class WordList {
  private headwords: Array<Headword & { entry: SearchResult }> = [];
  /** The entry for each name. */
  private entries = new Map<string, SearchResult>();
  /** The entry for the letters of each headword. */
  private byLetters = new Map<string, SearchResult>();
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
      const letters = lettersOf(key);
      this.headwords.push({ name: letters, commonness: Number(commonness), entry });
      if (!this.entries.has(headword)) this.entries.set(headword, entry);
      for (const name of names) this.entries.set(name, entry);
      this.byLetters.set(letters, entry);
    }
  }

  /** The words that a text may be a form of, a mistake for, or the start of. */
  near(text: string) {
    const letters = lettersOf(text);
    return letters
      ? findNear(letters, this.headwords, lettersOf(this.lookUp(text)?.key ?? ''))
      : [];
  }

  /** Ranks the entries that a reader may be typing, those only spelled like it last, or finds those with the words in quotation marks. */
  search(text: string): FoundEntry[] {
    if (piecesOf(text).some(isExact)) return this.containing(text).slice(0, LONGEST_LIST);
    const typed = normalizeLookup(text);
    const {
      same = [],
      sure = [],
      similar = [],
    } = Object.groupBy(this.near(text), ({ entry, mistakes, score }) => {
      if (mistakes > UNFINISHED) return 'similar';
      return score === -Infinity && normalizeLookup(entry.key) === typed ? 'same' : 'sure';
    });
    return [...same, ...sure, ...similar]
      .slice(0, LONGEST_LIST)
      .map(({ entry, mistakes }) => ({ ...entry, isSimilar: mistakes > UNFINISHED }));
  }

  /** The entries whose headwords contain the words of a text as they are, the shortest first. */
  private containing(text: string): FoundEntry[] {
    const spaced = (text: string) => ` ${wordsIn(text).join(' ')} `;
    const [typed, sought] = [lettersOf(text), spaced(text)];
    return this.headwords
      .filter(({ name, entry }) => name.includes(typed) && spaced(entry.key).includes(sought))
      .sort((a, b) => a.name.length - b.name.length)
      .map(({ entry }) => ({ ...entry, isSimilar: false }));
  }

  /** Finds the one entry for a word in the text, or only the one with that name for a word in quotation marks. */
  lookUp(text: string): SearchResult | undefined {
    const letters = lettersOf(text);
    if (isExact(text)) return this.byLetters.get(letters);
    return [normalizeLookup(text), letters, ...withoutEnding(letters)]
      .flatMap((name) => this.entries.get(name) ?? this.byLetters.get(name) ?? [])
      .at(0);
  }

  /** A text as it is, then as the dictionary writes its words, and as it writes the whole as one, each with what is in quotation marks. */
  formsOf(text: string): string[] {
    const written = (text: string) => this.lookUp(lettersOf(text))?.key ?? text;
    const pieces = piecesOf(text);
    const words = pieces.filter((piece) => !isExact(piece));
    const typed = words.join(' ');
    const forms = new Set([typed, words.map(written).join(' '), written(typed)]);
    return Array.from(forms, (form) => [form, ...pieces.filter(isExact)].join(' ').trim());
  }
}
