import { headingAt, isGallery, isSmall, type Chunk } from './chunk';
import type { Grid } from './page-grid';
import { cursorAt, type Cursor } from './place';
import { lastBand } from './plates';

/** Words in about a window of a text that scrolls smoothly, which is laid out by such stretches. */
const STRETCH = 300;
/** The most words that a picture before them can stand beside. */
const BESIDE = 80;

/** Whether a text can be divided before a word without changing the lines around it. */
function divides(text: Chunk, word: number): boolean {
  const kind = text.paragraphs.get(word);
  const [place, before] = [word, word - 1].map((at) => ({ word: at, offset: 0 }));
  if (!kind || kind === 'rest' || isSmall(text, place) || headingAt(text, before)) return false;
  if (kind === 'text' && isSmall(text, before)) return false;
  for (let at = word - BESIDE; at < word; at++) if (text.pictures.has(at)) return false;
  return true;
}

/** Where the stretch from a cursor ends. */
export function endOfStretch(text: Chunk, { chunk, word }: Cursor): Cursor {
  const { words } = text;
  let end = word + STRETCH;
  while (end < words.length && !divides(text, end)) end++;
  return end < words.length ? cursorAt(chunk, end) : cursorAt(chunk + 1);
}

/** Where the stretch or the band that ends at a cursor starts, or the chunk to load for it. */
export function startOfStretch(
  chunks: ReadonlyArray<Chunk | undefined>,
  end: Cursor,
  grid: Grid
): Cursor {
  const chunk = end.word || end.offset ? end.chunk : end.chunk - 1;
  const text = chunks[chunk];
  if (!text) return cursorAt(chunk);
  if (isGallery(text))
    return cursorAt(chunk, 0, (end.offset || lastBand(text, chunk, grid) + 1) - 1);
  let word = (end.word || text.words.length) - STRETCH;
  while (word > 0 && !divides(text, word)) word--;
  return cursorAt(chunk, Math.max(0, word));
}
