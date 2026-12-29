import type { Picture } from './chunk';

/** A place in a chunk: a word, and the characters of it that stand before the place. */
export interface Position {
  word: number;
  offset: number;
}

export interface Place extends Position {
  chunk: number;
}

export interface Cursor extends Place {
  /** Pictures passed in the text that did not fit in its column. */
  waiting: ReadonlyArray<Picture>;
}

/** Whether all of the chunks and their pictures are before a place. */
export function isEnd({ chunk, waiting }: Cursor, chunks: ReadonlyArray<unknown>): boolean {
  return chunk === chunks.length && !waiting.length;
}

/** A place where no pictures wait. */
export function cursorAt(chunk: number, word = 0, offset = 0): Cursor {
  return { chunk, word, offset, waiting: [] };
}

/** Before the first word stands the title page, and the pages of the contents follow it. */
export const TITLE = cursorAt(-1);
export const FIRST = cursorAt(0);

export function isSamePlace(a: Place, b: Place): boolean {
  return a.chunk === b.chunk && a.word === b.word && a.offset === b.offset;
}

export function isBefore(a: Place, b: Place): boolean {
  return a.chunk < b.chunk || (a.chunk === b.chunk && a.word < b.word);
}

/** A column of a page, and rems from the top of it. */
export interface Spot {
  column: number;
  top: number;
}

/** A paragraph or a picture where it stands. The height is that of a picture. */
export interface Placed extends Place, Spot {
  height?: number;
}

/** A page, or a stretch of a text that scrolls smoothly. */
export interface Layout {
  html: string;
  /** What starts on it, from the top down in each column. */
  places: ReadonlyArray<Placed>;
  /** Rems from its top to its foot. */
  height: number;
  /** Where the text after it starts. */
  next: Cursor;
}

export function lastAtOrBefore(sorted: ReadonlyArray<number>, value: number): number {
  const after = sorted.findIndex((item) => item > value);
  return (after < 0 ? sorted.length : after) - 1;
}
