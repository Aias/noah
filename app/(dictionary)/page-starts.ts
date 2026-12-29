import { isGallery, startsPage, startsParagraph, type Chunk } from './chunk';
import { layOutPage } from './layout-page';
import { LINE_HEIGHT, type Grid } from './page-grid';
import { cursorAt, isSamePlace, type Cursor, type Spot } from './place';
import { startOfStretch } from './stretch';

/** The starts of the lines before a place, up to a page of them, or of the chunk to load for them. */
function linesBefore(chunks: ReadonlyArray<Chunk | undefined>, end: Cursor, grid: Grid): Cursor[] {
  const mostLines = grid.columns * Math.floor(grid.columnHeight / LINE_HEIGHT);
  let starts: Cursor[] = [];
  let { chunk, word, offset } = end;
  while (starts.length < mostLines && (chunk || word || offset)) {
    if (!word && !offset) {
      if (starts.length && startsPage(chunks, chunk)) break;
      word = chunks[--chunk]?.words.length ?? 0;
    }
    const text = chunks[chunk];
    if (!text) return [cursorAt(chunk)];
    let first = offset ? word : word - 1;
    while (!startsParagraph(text, { word: first, offset: 0 })) first--;
    const paragraph = { word: first, offset: 0 };
    const lines = grid.typesetter.lines(text, paragraph, grid.columnWidth, 0, 0, { word, offset });
    const at = chunk;
    starts = [...lines.map(({ start }) => cursorAt(at, start.word, start.offset)), ...starts];
    ({ word, offset } = paragraph);
  }
  return starts;
}

/** Finds the first of some places, in the order of the text, that passes a test. The last one does. */
function firstWhere(starts: ReadonlyArray<Cursor>, passes: (start: Cursor) => boolean): number {
  let first = 0;
  let last = starts.length - 1;
  while (first < last) {
    const middle = (first + last) >> 1;
    if (passes(starts[middle])) last = middle;
    else first = middle + 1;
  }
  return first;
}

/**
 * Finds the earliest line from which the text up to `end` fits on one page. A picture too tall to
 * stand below its own line there gets a page to itself. If the text has not loaded, the result is
 * the start of the chunk to load.
 */
export function startOfPageBefore(
  chunks: ReadonlyArray<Chunk | undefined>,
  end: Cursor,
  grid: Grid
): Cursor {
  if (grid.isSmooth || isGallery(chunks[end.chunk - (end.offset ? 0 : 1)]))
    return startOfStretch(chunks, end, grid);
  const starts = linesBefore(chunks, end, grid);
  const layOut = (start: Cursor) => layOutPage(chunks, start, grid, end).next;
  const start =
    starts[
      firstWhere(starts, (from) => {
        const next = layOut(from);
        return isSamePlace(next, end) && next.waiting.length === end.waiting.length;
      })
    ];
  const next = layOut(start);
  return next.waiting.length > end.waiting.length ? next : start;
}

/**
 * Finds the line that starts the page on which an entry stands nearest to a spot. If the text before
 * the entry has not loaded, the result is the start of the chunk to load.
 */
export function startOfPageAround(
  chunks: ReadonlyArray<Chunk | undefined>,
  entry: Cursor,
  spot: Spot,
  grid: Grid
): Cursor {
  const starts = [...linesBefore(chunks, entry, grid), entry];
  if (!chunks[starts[0].chunk]) return starts[0];
  const below = (start: Cursor) => {
    const { places } = layOutPage(chunks, start, grid);
    const found = places.find((place) => isSamePlace(place, entry));
    return found
      ? (found.column - spot.column) * grid.columnHeight + found.top - spot.top
      : Infinity;
  };
  const above = firstWhere(starts, (start) => below(start) <= 0);
  const [earlier, start] = above ? starts.slice(above - 1) : [starts[0], starts[0]];
  return below(earlier) < -below(start) ? earlier : start;
}
