import { BOOKMARKS, isBookmark } from './bookmarks';
import { meaningAt, paragraphAt, type Chunk } from './chunk';
import { CONTENTS } from './contents';
import type { Edition } from './edition';
import { AUTHORS, chunkFor, filingKey, isInGallery, isSection } from './format';
import { lettersOf, type FoundMatch } from './found-marks';
import { layOutPage } from './layout-page';
import { HEAD, type Grid } from './page-grid';
import { startOfPageAround } from './page-starts';
import { cursorAt, FIRST, isBefore, isSamePlace, type Cursor, type Spot } from './place';
import { bandAround } from './plates';
import type { Track } from './track';
import { pixelsPerRem } from './typesetter';

/** The headword or the meaning that is marked. */
export interface Opened extends Cursor {
  /** The address that it was opened at, such as "bottom/1/8". The thesaurus marks only the headword. */
  id: string;
  /** Letters of its text to outline. */
  outlined?: Chunk['outlined'];
}

/** Where to open an edition. */
export interface Page {
  edition: Edition;
  start: Cursor;
  /** Pixels from the start to the top of the view, in a text that scrolls smoothly. */
  offset?: number;
  /** The headword that starts the page after a resize. */
  place: Cursor;
  opened?: Opened;
}

function spotOf(line: Element): Spot {
  const column = line.parentElement?.parentElement;
  const top = line.closest('.dictionary')?.getBoundingClientRect().top ?? 0;
  return {
    column: Array.from(column?.parentElement?.children ?? []).findIndex((item) => item === column),
    top: (line.getBoundingClientRect().top - top) / pixelsPerRem() - HEAD,
  };
}

/** Where to start a page to show a place. A picture stands in the middle of the window. */
export function startAt(
  place: Cursor,
  { chunks }: Edition,
  grid: Grid
): Pick<Page, 'start' | 'offset'> {
  const text = chunks[place.chunk];
  if (!text || !isInGallery(text.slugs[0])) return { start: place };
  const { band, above } = bandAround(text, place, grid);
  return { start: cursorAt(place.chunk, 0, band), offset: above * pixelsPerRem() };
}

/**
 * Loads the page for a headword, which stands near a line of the page in view if one is given. A
 * match in its entry is on the page too.
 */
export async function findPage(
  id: string,
  edition: Edition,
  track: Track,
  line?: Element,
  match?: FoundMatch
): Promise<Page> {
  if (!id || id === CONTENTS) {
    const start = cursorAt(-1, id ? 1 : 0);
    return { edition, start, place: start };
  }
  if (id.startsWith(AUTHORS)) {
    const quotations = await edition.quotationsFrom(id.slice(AUTHORS.length));
    if (quotations) {
      await quotations.load(0);
      return { edition: quotations, start: FIRST, place: FIRST };
    }
  }
  if (id.startsWith(BOOKMARKS)) {
    const word = id.slice(BOOKMARKS.length);
    const book = isBookmark(word) ? await edition.bookmarks() : edition;
    return findPage(word, book, track, line, match);
  }
  const { index, chunks } = edition;
  const spot = line && !isInGallery(id) ? spotOf(line) : undefined;
  const [slug, number = '1', meaning] = isSection(id) ? [id] : id.split('/');
  const chunk = chunkFor(slug, index);
  await Promise.all([edition.load(chunk), spot && chunk && edition.load(chunk - 1)]);
  const text = chunks[chunk];
  if (!text) throw new Error(`Text ${chunk} did not load`);
  let found = text.slugs.indexOf(slug);
  if (found < 0)
    found = isSection(slug)
      ? 0
      : text.slugs.findIndex((other) => filingKey(other) >= filingKey(slug));
  const isBetween = found < 0 && chunk + 1 < index.length;
  if (found < 0) found = text.slugs.length - 1;
  const [first, next] = text.headwords[found].slice(Number(number) - 1);
  let place = isBetween
    ? cursorAt(chunk + 1)
    : cursorAt(chunk, first < next ? first : text.entries[found]);
  const marked = meaning ? meaningAt(text, meaning, first, next) : undefined;
  const outlined = match && lettersOf(text, first, next, match);
  const opened = { ...place, word: marked ?? place.word, id, outlined };
  if (isInGallery(id)) return { edition, place, opened, ...startAt(place, edition, track.grid) };
  const { grid } = track;
  const pages = { ...grid, isSmooth: false };
  const last = cursorAt(chunk, outlined?.word ?? opened.word);
  /** Where else the page can start, when it is too short to show the last place. */
  const laterStarts = [opened, cursorAt(chunk, paragraphAt(text, last.word))];
  for (;;) {
    const start = spot && !grid.isSmooth ? startOfPageAround(chunks, place, spot, grid) : place;
    const { places, next } = layOutPage(chunks, start, pages);
    if (!chunks[next.chunk] && next.chunk < index.length) await edition.load(next.chunk);
    else if (!laterStarts.length || isBefore(last, next)) {
      const { top = 0 } = places.find((other) => isSamePlace(other, opened)) ?? {};
      const above = spot ? Math.min(spot.top, grid.columnHeight - top - 1) : 0;
      const offset = -Math.max(0, above) * pixelsPerRem();
      return { edition, start, offset, place, opened };
    } else place = laterStarts.shift() ?? place;
  }
}
