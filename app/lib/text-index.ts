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

interface Term {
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

/** The words that a search looked for. */
export interface Sought {
  stems: string[];
  /** The abbreviations that stand for them. */
  abbreviations: Abbreviations;
}

/** The words of a text that a search looked for. */
export function matchesIn(text: string, { stems, abbreviations }: Sought): Term[] {
  return Array.from(termsIn(text, abbreviations)).filter((term) =>
    term.stems.some((stem) => stems.includes(stem))
  );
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

/** The most that a word can count in a headword. */
export const HEAVIEST = 35;

/** The weight of the entry of a text itself, which is more than any other. */
const OWN = Number.MAX_VALUE;

/** The headwords that contain a word: how much they say about it, and a bit for each part with it. */
type Postings = Map<number, { weight: number; parts: number }>;

const POSTING = /([0-9a-z]+)([A-H])([0-9a-z])/g;

/** Writes a headword in the line of a stem: the step from the one before it, its parts as a letter, and its weight. */
export function writePosting(step: number, parts: number, weight: number): string {
  return step.toString(36) + String.fromCharCode(65 + parts) + weight.toString(36);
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
    const all = Array.from(termsIn(text), ({ word }) => word);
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
    return this.summary.common.includes(porterStem(lettersOf(word)));
  }

  /** Other words that are spelled like one, each with a stem of its own. */
  private near(word: string): ReturnType<WordList['near']> {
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
    const sought = text.split(/\s+/).filter(isSought).join(' ');
    const own = this.words.lookUp(sought)?.slug;
    const forms = this.words
      .formsOf(sought)
      .map((form) => Array.from(termsIn(form), ({ word }) => word).filter(isSought));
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
    const stems = forms.flat().map(porterStem);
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

  /** The headwords with a word. They weigh more when fewer of them have it. */
  private async postingsOf(word: string): Promise<Postings> {
    const stem = porterStem(word);
    const { files } = this.summary;
    const text = `\n${await this.read(
      files[
        Math.max(
          0,
          files.findLastIndex(({ first }) => first <= stem)
        )
      ].file
    )}`;
    const start = text.indexOf(`\n${stem} `) + 1;
    if (!start) return new Map();
    const line = text.slice(start + stem.length + 1, text.indexOf('\n', start));
    const written = Array.from(line.matchAll(POSTING));
    const rarity = Math.log(
      1 + (this.words.numbered.length - written.length + 0.5) / (written.length + 0.5)
    );
    let number = 0;
    return new Map(
      written.map(([, step, parts, weight]) => {
        number += parseInt(step, 36);
        return [number, { weight: parseInt(weight, 36) * rarity, parts: parts.charCodeAt(0) - 65 }];
      })
    );
  }
}
