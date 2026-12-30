import { filingKey } from '~/(dictionary)/format';
import type { WordList } from './lookup';
import { porterStem } from './stemmer';
import type { FoundHeadword } from './types';

/** What a search knows before it reads any file of the index. */
export interface IndexSummary {
  /** The files in `/text`, each with its first stem, in the order of the stems. */
  files: Array<{ first: string; file: string }>;
  /** Stems that are in too many headwords to look for. */
  common: string[];
  /** The words that an abbreviation of the book stands for, as "Icel" stands for "icelandic". */
  abbreviations: Abbreviations;
}

type Abbreviations = Record<string, string[]>;

export interface Term {
  /** The word without its marks and accents. */
  word: string;
  /** The stems of the word and of what it may stand for. */
  stems: string[];
  /** Characters before the word in the text, and before what follows it. */
  start: number;
  end: number;
}

/** Marks between the letters of a word that a reader doesn't type. */
const MARKS = /[\u0300-\u036F\u00AD\u2060′ˊ″]/g;
const WORDS = /[\p{L}\p{N}](?:[\u0300-\u036F\u00AD\u2060′ˊ″]*[\p{L}\p{N}])*/gu;

/** The letters of a text without their accents, each in its place. */
function withoutAccents(text: string): string {
  return text.replace(/[^\0-\x7F]/g, (letter) => letter.normalize('NFD')[0]);
}

/** The letters and numbers of a text, by which searches compare it. */
export function lettersOf(text: string): string {
  return withoutAccents(text)
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase()
    .replaceAll('æ', 'ae')
    .replaceAll('œ', 'oe');
}

/** The words of a text. */
export function* termsIn(text: string, abbreviations: Abbreviations = {}): Generator<Term> {
  for (const { 0: written, index: start } of withoutAccents(text).matchAll(WORDS)) {
    const end = start + written.length;
    const letters = written.replace(MARKS, '');
    const word = lettersOf(letters);
    const stands = text[end] === '.' && Object.hasOwn(abbreviations, letters);
    const stems = [word, ...(stands ? abbreviations[letters] : [])].map(porterStem);
    yield { word, stems, start, end };
  }
}

export function wordsIn(text: string): string[] {
  return Array.from(termsIn(text), ({ word }) => word);
}

const PIECES = /["“”][^"“”]+["“”]|[^\s"“”]+/g;

/** Whether a piece of what a reader typed is in quotation marks, to be found only as it is. */
export function isExact(piece: string): boolean {
  return /^["“”]/.test(piece);
}

/** The words that a reader typed, with those in quotation marks as one piece. */
export function piecesOf(text: string): string[] {
  return (text.match(PIECES) ?? []).flatMap((piece) => {
    if (!isExact(piece)) return piece;
    const words = wordsIn(piece);
    return words.length ? `"${words.join(' ')}"` : [];
  });
}

/** What to look for: each word of a text, and what is in quotation marks. */
export function soughtIn(text: string): string[] {
  return piecesOf(text).flatMap((piece) => (isExact(piece) ? piece : wordsIn(piece)));
}

const stemOf = (sought: string) => (isExact(sought) ? sought : porterStem(sought));

/** What a search looked for. */
export interface Sought {
  /** The stems of words, and what was in quotation marks. */
  stems: string[];
  /** The abbreviations that stand for them. */
  abbreviations: Abbreviations;
}

/** Some words in a row that a search looked for, each with what it is a match for. */
interface Match<Word> {
  words: Word[];
  first: Word;
  last: Word;
}

/** Finds what a search looked for among the words of a text. */
export function matchesAmong<Word extends Pick<Term, 'word' | 'stems'>>(
  terms: ReadonlyArray<Word>,
  { stems }: Sought
): Array<Match<Word>> {
  const found = terms.map((term) => term.stems.filter((stem) => stems.includes(stem)));
  for (const exact of stems.filter(isExact)) {
    const words = wordsIn(exact);
    for (const start of terms.keys())
      if (words.every((word, i) => terms.at(start + i)?.word === word))
        for (const i of words.keys()) found[start + i].push(exact);
  }
  const matches: Array<Match<Word>> = [];
  for (const [i, term] of terms.entries()) {
    if (!found[i].length) continue;
    const word = { ...term, stems: found[i] };
    const before = found[i - 1]?.length ? matches.at(-1) : undefined;
    before?.words.push(word);
    if (before) before.last = word;
    else matches.push({ words: [word], first: word, last: word });
  }
  return matches;
}

/** Finds what a search looked for in a text. */
export function matchesIn(text: string, sought: Sought): Array<Match<Term>> {
  return matchesAmong(Array.from(termsIn(text, sought.abbreviations)), sought);
}

/** Another word to look for, and how many headwords that would find. */
export interface SimilarTerm {
  word: string;
  total: number;
}

export interface FoundText {
  sought: Sought;
  /** The best first. */
  headwords: FoundHeadword[];
  /** What was typed that no entry contains. */
  missing?: string;
  /** What was typed that too many entries contain. */
  common?: string;
  /** The word that was looked for in place of a missing one. */
  shown?: string;
  similar: SimilarTerm[];
}

/** The most words to offer in place of one. */
const MOST_SIMILAR = 3;
/** How far a correction is ahead of the next one when it is the only one worth showing. */
const CLEAR_LEAD = 0.3;
/** The most mistakes for a word to be offered. Those further away are other words, as "bookkeeping" is for "beekeeping". */
const MOST_MISTAKES = 1.5;
/** The most mistakes for a correction to be shown before the reader chooses it. */
const FEW_MISTAKES = 1;
/** The most common that a word can be, by the logarithm in the list of words, and still look like a mistake. */
const RARE = 4;
/** How much more common the word is that it looks like a mistake for. */
const COMMONER = 2;

/** What a word weighs less than in every headword. */
export const HEAVIEST = 36;

/** The weight of the entry of a text itself, which is more than any other. */
const OWN = Number.MAX_VALUE;

/** The headwords that contain a word: how much they say about it, a bit for each part with it, and its places as they are written. */
type Postings = Map<number, { weight: number; parts: number; places?: string }>;

const POSTING = /([0-9a-z]+)([A-P])([0-9a-z])([^,]+),/g;

/** From the place of a word to that of the next one. The numbers between them tell the part that the word is in. */
export const PLACE = 4;

/** Writes a headword in the line of a word: the step from the one before it, its parts as a letter, its weight, and the steps between the places of the word. */
export function writePosting(
  step: number,
  parts: number,
  weight: number,
  places: number[]
): string {
  const steps = places.map((place, i) => (place - (places[i - 1] ?? 0)).toString(36));
  return `${step.toString(36)}${String.fromCharCode(65 + parts)}${weight.toString(36)}${steps.join('.')},`;
}

function readPlaces(places = ''): number[] {
  let place = 0;
  return places.split('.').map((step) => (place += parseInt(step, 36)));
}

/** What a word weighs in two of its forms together, by the formula that `scripts/text-index.ts` weighs each with. */
function together(a: number, b: number): number {
  const counts = a / (HEAVIEST - a) + b / (HEAVIEST - b);
  return (HEAVIEST * counts) / (counts + 1);
}

/** Finds headwords by the words of their entries, in files that `scripts/text-index.ts` writes. */
export class TextIndex {
  constructor(
    private summary: IndexSummary,
    private words: WordList,
    private read: (file: string) => Promise<string>
  ) {}

  /** Finds the headwords that contain all the words of a text, or words that it may be a mistake for. */
  async search(text: string): Promise<FoundText> {
    const all = soughtIn(text);
    const typed = Array.from(new Set(all)).filter((word) => !this.isCommon(word));
    const found = await this.find(text);
    if (!typed.length) return { ...found, common: all.length ? text.trim() : undefined };
    if (found.headwords.length)
      return { ...found, similar: typed.length > 1 ? [] : await this.commonerThan(typed[0]) };
    const postings = await Promise.all(typed.map((word) => this.postingsOf(word)));
    const at = postings.findIndex(({ size }) => !size);
    if (at < 0) return { ...found, missing: text.trim() };
    const missing = typed[at];
    const [first, second] = this.near(missing);
    if (!first) return { ...found, missing };
    const isUnfinished = at === typed.length - 1 && first.name.startsWith(missing);
    const isClear = isUnfinished || !second || second.score - first.score >= CLEAR_LEAD;
    const similar = await this.withTotals(typed, at, isClear ? 1 : MOST_SIMILAR);
    if (!similar.length || (!isUnfinished && first.mistakes > FEW_MISTAKES))
      return { ...found, missing, similar };
    const [{ word: shown }] = similar;
    return {
      ...(await this.find(typed.with(at, shown).join(' '))),
      missing: isUnfinished ? undefined : missing,
      shown,
      similar: isClear ? [] : similar,
    };
  }

  private isCommon(word: string): boolean {
    return !isExact(word) && this.summary.common.includes(porterStem(lettersOf(word)));
  }

  /** Other words that are spelled like one, each with a stem of its own. */
  private near(word: string): ReturnType<WordList['near']> {
    if (isExact(word)) return [];
    const stems = new Set(this.words.formsOf(word).map((form) => porterStem(lettersOf(form))));
    return this.words.near(word).filter(({ name, commonness, mistakes }) => {
      const stem = porterStem(name);
      const isFar = mistakes > MOST_MISTAKES;
      if (isFar || !commonness || stems.has(stem) || this.isCommon(name)) return false;
      stems.add(stem);
      return true;
    });
  }

  /** The word that a rare one may be a mistake for. */
  private async commonerThan(word: string): Promise<SimilarTerm[]> {
    const { commonness = 0 } = this.words.near(word).find(({ name }) => name === word) ?? {};
    const [other] = commonness > RARE ? [] : this.near(word);
    const isLikely =
      other?.mistakes < 1 &&
      other.commonness >= commonness + COMMONER &&
      !other.name.startsWith(word);
    return isLikely ? this.withTotals([word], 0, 1) : [];
  }

  /** The nearest words that find something in place of a typed one. */
  private async withTotals(typed: string[], at: number, most: number): Promise<SimilarTerm[]> {
    const similar = this.near(typed[at])
      .slice(0, most)
      .map(async ({ name: word }) => {
        const { headwords } = await this.find(typed.with(at, word).join(' '));
        return { word, total: headwords.length };
      });
    return (await Promise.all(similar)).filter(({ total }) => total);
  }

  /** The headwords that contain all the words of a text, in any of its forms. Its own entry comes first. */
  private async find(text: string): Promise<FoundText> {
    const { numbered } = this.words;
    const isSought = (word: string) => !this.isCommon(word);
    const sought = piecesOf(text).filter(isSought).join(' ');
    const own = this.words.lookUp(sought)?.slug;
    const forms = this.words.formsOf(sought).map((form) => soughtIn(form).filter(isSought));
    const found: Postings = new Map();
    for (const words of forms) {
      const [first, ...others] = await Promise.all(words.map((word) => this.postingsOf(word)));
      for (const [number, posting] of first ?? []) {
        const postings = [posting, ...others.flatMap((other) => other.get(number) ?? [])];
        const isOwn = numbered[number].slug.split('/')[0] === own;
        const weight = isOwn ? OWN : postings.reduce((sum, { weight }) => sum + weight, 0);
        if (postings.length < words.length || weight < (found.get(number)?.weight ?? 0)) continue;
        const parts = postings.reduce((shared, { parts }) => shared & parts, posting.parts);
        found.set(number, { weight, parts });
      }
    }
    const stems = forms.flat().map(stemOf);
    const { abbreviations } = this.summary;
    return {
      sought: {
        stems,
        abbreviations: Object.fromEntries(
          Object.entries(abbreviations).filter(([, stands]) =>
            stands.some((word) => stems.includes(porterStem(word)))
          )
        ),
      },
      headwords: Array.from(found)
        .sort(([a, x], [b, y]) => y.weight - x.weight || a - b)
        .map(([number, { weight, parts }]) => {
          const headword = numbered[number];
          const letter = filingKey(headword.key)[0] ?? '';
          return { ...headword, letter, isOwn: weight === OWN, parts };
        }),
      similar: [],
    };
  }

  /** The headwords with a word in any form, or with what is in quotation marks. */
  private async postingsOf(sought: string): Promise<Postings> {
    if (!isExact(sought)) return this.readStem(porterStem(sought));
    const [first, ...others] = await Promise.all(
      wordsIn(sought).map((word) => this.readStem(porterStem(word), word))
    );
    const found: Postings = new Map();
    for (const [number, posting] of first) {
      const next = others.flatMap((other) => other.get(number) ?? []);
      if (next.length < others.length) continue;
      const following = next.map(({ places }) => new Set(readPlaces(places)));
      const starts = readPlaces(posting.places).filter((place) =>
        following.every((places, i) => places.has(place + PLACE * (i + 1)))
      );
      if (!starts.length) continue;
      const weight = next.reduce((sum, { weight }) => sum + weight, posting.weight);
      const parts = starts.reduce((parts, place) => parts | (1 << (place % PLACE)), 0);
      found.set(number, { ...posting, weight, parts });
    }
    return found;
  }

  /** The headwords with the words of a stem, or with only one of them. They weigh more when fewer have it. */
  private async readStem(stem: string, word = String.raw`\S+`): Promise<Postings> {
    const { files } = this.summary;
    const at = files.findLastIndex(({ first }) => first <= stem);
    const text = await this.read(files[Math.max(0, at)].file);
    const found: Postings = new Map();
    for (const [, line] of text.matchAll(new RegExp(`^${stem} ${word} (.+)$`, 'gm'))) {
      let number = 0;
      for (const [, step, letter, written, places] of line.matchAll(POSTING)) {
        number += parseInt(step, 36);
        const weight = parseInt(written, 36);
        const parts = letter.charCodeAt(0) - 65;
        const other = found.get(number);
        found.set(number, {
          weight: other ? together(weight, other.weight) : weight,
          parts: other ? parts | other.parts : parts,
          places,
        });
      }
    }
    const { length } = this.words.numbered;
    const rarity = Math.log(1 + (length - found.size + 0.5) / (found.size + 0.5));
    for (const posting of found.values()) posting.weight *= rarity;
    return found;
  }
}
