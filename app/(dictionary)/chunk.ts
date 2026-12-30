import { headwordId, isInGallery, isSection } from './format';
import { lastAtOrBefore, type Position } from './place';
import type { measureSample } from './type-sample';

export interface Picture {
  /** Empty for a picture made of letters, as beside Abracadabra, whose lines are the description. */
  file: string;
  width: number;
  height: number;
  description: string;
  /** The layers of the background that color the notes of its scale. */
  scale: string;
  /** Its place in the gallery, if it has one. */
  address?: string;
  /** Whether it is only in the Appendix. */
  isInAppendix: boolean;
  caption: Chunk;
}

/** What stands before a word. A line may break at a space or a break. */
export type Before = 'space' | 'break' | 'tie' | 'nothing' | 'paragraph' | 'author';

export type Heading = 'title' | 'heading';

/** The rest of a paragraph stands after a quotation, without an indent. */
export type Kind = 'entry' | 'text' | 'rest' | 'quotation' | 'verse' | 'note' | 'legend' | Heading;

/** Whether a paragraph is set small, from the edge that quotations and notes share. */
export function isInset(kind?: Kind): boolean {
  return kind === 'quotation' || kind === 'verse' || kind === 'note' || kind === 'legend';
}

/** A place where a word may be divided. */
interface Division {
  characters: number;
  widthBefore: number;
  widthAfter: number;
}

export interface Word {
  text: string;
  style: number;
  width: number;
  hangingAtStart: number;
  hangingAtEnd: number;
  divisions: Division[];
  /** Rems of a picture that is taller than the text. */
  height?: number;
  /** What draws a mark or a picture, which is not text. */
  html?: string;
  /** Draws a sample of type at a scale. */
  draw?: ReturnType<typeof measureSample>;
  /** Rems from the edge of a table to the cell that starts here, where its rows run on. */
  cellStart?: number;
  /** Rems of the space before it, in a heading. */
  space?: number;
}

export interface Chunk {
  text: string;
  words: Word[];
  before: Before[];
  slugs: string[];
  /** First word of each entry. */
  entries: number[];
  /** First word of each headword of each entry. One without text has the same as the next. */
  headwords: number[][];
  /** Kinds of the paragraphs, by their first words. */
  paragraphs: Map<number, Kind>;
  /** Slug of the entry or section that a word links to, or the address of a section of the guide. */
  links: Map<number, string>;
  /** Pictures after a word. */
  pictures: Map<number, Picture[]>;
  /** What stands before each cell of each table. */
  tables: number[][];
  /** The lines already planned for columns of `width`. */
  lines: Map<string, Line[]>;
  width: number;
  /** The match that the reader opened, which has an outline: its first word, the letter that it starts at, its last word, and the letter after it. */
  outlined?: { word: number; start: number; last: number; end: number };
}

export interface Line {
  start: Position;
  end: Position;
  /** Rems to add to each space. */
  spacing: number;
  /** Rems from the edge of the column to the text, negative when a mark hangs outside. */
  indent: number;
  /** Rems between the text and its author. */
  authorGap: number;
  /** Rems of its tallest picture. */
  height: number;
}

export function startsParagraph({ before }: Chunk, { word, offset }: Position): boolean {
  return !offset && before[word] === 'paragraph';
}

export function startsEntry(chunk: Chunk, { word, offset }: Position): boolean {
  return !offset && chunk.paragraphs.get(word) === 'entry';
}

export function startsLegend(chunk: Chunk, { word, offset }: Position): boolean {
  return !offset && chunk.paragraphs.get(word) === 'legend';
}

/** The first word of the paragraph around a word. */
export function paragraphAt({ paragraphs }: Chunk, word: number): number {
  let first = word;
  while (first && !paragraphs.has(first)) first--;
  return first;
}

export function kindOf(chunk: Chunk, word: number): Kind | undefined {
  return chunk.paragraphs.get(paragraphAt(chunk, word));
}

/** Whether the whole paragraph around a place is set small. */
export function isSmall(chunk: Chunk, { word }: Position): boolean {
  return isInset(kindOf(chunk, word));
}

export function isHeading(kind?: Kind): kind is Heading {
  return kind === 'title' || kind === 'heading';
}

/** Which kind of heading a place stands in, if any. */
export function headingAt(chunk: Chunk, { word }: Position): Heading | undefined {
  const kind = kindOf(chunk, word);
  return isHeading(kind) ? kind : undefined;
}

/** Whether a chunk stands in the gallery. */
export function isGallery(chunk?: Chunk): boolean {
  return isInGallery(chunk?.slugs[0] ?? '');
}

/** Whether a chunk starts at the top of a page: a section, or the text after one. */
export function startsPage(chunks: ReadonlyArray<Chunk | undefined>, chunk: number): boolean {
  return [chunk - 1, chunk].some((at) => isSection(chunks[at]?.slugs[0] ?? ''));
}

/** The id of the headword, or the slug of the section, that a word of the text belongs to. */
export function headwordAt({ slugs, entries, headwords }: Chunk, word: number): string {
  const entry = lastAtOrBefore(entries, word);
  return headwordId(slugs[entry], lastAtOrBefore(headwords[entry], word));
}

/** The first word of a numbered meaning that stands between a headword and the next one. */
export function meaningAt(
  { words, before, paragraphs }: Chunk,
  number: string,
  headword: number,
  next: number
): number | undefined {
  for (let first = headword + 1; first < next; first++) {
    if (!paragraphs.has(first)) continue;
    let text = '';
    for (let word = first; word === first || before[word] === 'nothing'; word++)
      if (!words[word].html) text += words[word].text;
    if (text.replace(/\.$/, '') === number) return first;
  }
  return undefined;
}
