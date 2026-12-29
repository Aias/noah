import { BOOKMARK_PATH, HEADWORD } from './bookmarks';
import { headwordId, isInGallery, isSection } from './format';
import { SHOWS_KEY } from './key-line';
import { lastBand, layOutPlates } from './plates';
import {
  engraving,
  headingAt,
  isSmall,
  PICTURE_SCALE,
  startsEntry,
  startsLegend,
  startsParagraph,
  type Chunk,
  type Line,
  type Picture,
  type Position,
  type Typesetter,
} from './text';

/** Sizes in rems. */
export const FONT_SIZE = 0.8125;
export const CAPTION_SIZE = 0.6875;
/** Space before each headword, as in the printed book. */
export const INDENT = 0.6875;
/** Space above each headword. */
const ENTRY_GAP = 0.25;
/** Space above a heading, and around the title of a section. */
const HEADING_GAP = 0.75;
/** Space between two sections that don't start on pages of their own. */
const SECTION_GAP = 3;
const LINE_HEIGHT = 1;
const TITLE_LINE_HEIGHT = 1.625;
const SMALL_LINE_HEIGHT = 0.875;
/** The height of a line of verse, a note or a table in the sections before the entries. */
const SECTION_SMALL_LINE_HEIGHT = 0.9375;
/** Space between text and the smaller type of a quotation or a note. */
const SMALL_GAP = 0.125;
/** Space between paragraphs of a section, and around its verse, its tables and its numbered parts. */
const PARAGRAPH_GAP = 0.25;
const PART_GAP = 0.5;
const CAPTION_LINE_HEIGHT = 0.8125;
const MIN_COLUMN = 19.5;
const COLUMN_GAP = 2.25;
const MARGIN = 1;
/** The line of words over the text. */
export const HEAD = 1.5;
/** Room above the foot of a section's pages for the link that skips to the entries. */
const SKIP_LINK = 2.25;
/** The line that explains the marks of pronunciation. */
const FOOT = 1.75;
const PICTURE_GAP = 0.75;
const NARROWEST_CAPTION = 6;
const NARROWEST_TEXT = 8.5;
/** Lines that a heading needs below it in its column. */
const HEADING_FOLLOWERS = 3;
/** What each line gains in height when the text is twice as large as a browser usually sets it. */
const LEADING_GROWTH = 0.15;
const USUAL_REM = 16;
/** What each line of a column may gain in height to end at its foot. */
const MOST_LEADING = 0.15;
/** Words in about a window of a text that scrolls smoothly, which is laid out by such stretches. */
const STRETCH = 300;
/** The most words that a picture before them can stand beside. */
const BESIDE = 80;
/** How much of the height of a page a short text fills before it takes another column. */
const TALLEST_SHARE = 0.6;

/** Pictures shrink to this scale at most to leave room for text beside them. */
const SMALLEST_PICTURE_SCALE = 0.5 / 16;

export interface Grid {
  columns: number;
  columnWidth: number;
  columnHeight: number;
  /** What each line gains in height because the text is large. */
  leading: number;
  /** The width of the gallery, beside the list of its subjects. */
  platesWidth: number;
  /** Whether the text scrolls smoothly, which it does in a single column, instead of filling pages. */
  isSmooth: boolean;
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

interface PlacedPicture {
  html: string;
  width: number;
  rows: number;
}

export function lastAtOrBefore(sorted: ReadonlyArray<number>, value: number): number {
  const after = sorted.findIndex((item) => item > value);
  return (after < 0 ? sorted.length : after) - 1;
}

function isGallery(chunk?: Chunk): boolean {
  return isInGallery(chunk?.slugs[0] ?? '');
}

/** Whether a chunk starts at the top of a page: a section, or the text after one. */
function startsPage(chunks: ReadonlyArray<Chunk | undefined>, chunk: number): boolean {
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

/** Marks the headword, the picture or the meaning at a place on some pages, and nothing else. */
export function markPlace(pages: Element, { chunk, word }: Place): void {
  const place = `"${chunk}-${word}"`;
  const at = `[data-start=${place}]`;
  const meaning = `[data-paragraph=${place}] > :nth-child(1 of .font-bold, .italic)`;
  pages.querySelector('[aria-current]')?.removeAttribute('aria-current');
  pages
    .querySelector(`${at}${HEADWORD}, .plates a${at}, ${meaning}`)
    ?.setAttribute('aria-current', 'location');
}

/**
 * A bookmark, which stands in the indent before the headword. It is drawn slightly
 * low in its box, because the notch at the bottom makes it look higher than it is.
 */
function bookmarkButton(chunk: Chunk, word: number): string {
  const id = headwordAt(chunk, word);
  if (isSection(id)) return '';
  return (
    `<button type="button" class="bookmark" value="${id}" aria-label="Bookmark ${id.replace(/[_/]/g, ' ')}">` +
    `<svg viewBox="3.625 1.16 8.75 12.9"><path d="${BOOKMARK_PATH}"/></svg></button>`
  );
}

/** Divides a window into as many columns as fit. Its sizes are in rems of some pixels. */
export function pageGrid(
  windowWidth: number,
  windowHeight: number,
  rem: number,
  subjectsWidth: number
): Grid {
  const width = windowWidth - 2 * MARGIN;
  const columns = Math.max(1, Math.floor((width + COLUMN_GAP) / (MIN_COLUMN + COLUMN_GAP)));
  return {
    columns,
    columnWidth: (width - (columns - 1) * COLUMN_GAP) / columns,
    columnHeight: Math.max(LINE_HEIGHT, windowHeight - HEAD - (SHOWS_KEY ? FOOT : MARGIN)),
    leading: LEADING_GROWTH * Math.max(0, rem / USUAL_REM - 1),
    platesWidth: width - subjectsWidth,
    isSmooth: columns === 1,
  };
}

/** Sets the letters of a picture where they stand in its lines. */
function letters({ width, height, description }: Picture, size: string): string {
  const lines = description.split(' ');
  const column = width / Math.max(...lines.map((line) => line.length));
  const rows = lines.flatMap((line, row) =>
    Array.from(
      line.matchAll(/[^\u00A0]+/g),
      ({ 0: text, index }) =>
        `<text x="${(index + text.length / 2) * column}" y="${((row + 0.85) * height) / lines.length}">${text}</text>`
    )
  );
  return (
    `<svg viewBox="0 0 ${width} ${height}" fill="currentColor" font-size="13" text-anchor="middle" style="${size}">` +
    `${rows.join('')}</svg>`
  );
}

function placePicture(picture: Picture, { captions }: Typesetter, grid: Grid): PlacedPicture {
  const besideText = grid.columnWidth - NARROWEST_TEXT - PICTURE_GAP;
  const scaled = picture.width * PICTURE_SCALE;
  let width =
    scaled > besideText && picture.width * SMALLEST_PICTURE_SCALE <= besideText
      ? besideText
      : Math.min(scaled, grid.columnWidth);
  const captionWidth = Math.max(width, NARROWEST_CAPTION);
  const caption =
    captions && picture.caption.words.length
      ? captions.lines(picture.caption, { word: 0, offset: 0 }, captionWidth)
      : [];
  const captionHeight = caption.length * CAPTION_LINE_HEIGHT;
  const lineHeight = LINE_HEIGHT + grid.leading;
  const tallest = Math.floor(grid.columnHeight) - captionHeight - lineHeight;
  width = Math.min(width, (tallest * picture.width) / picture.height);
  const height = (width * picture.height) / picture.width;
  const rows = Math.ceil((height + captionHeight + lineHeight / 2) / lineHeight);
  const size = `width:${width}rem;height:${height}rem`;
  return {
    html:
      (picture.file ? engraving(picture, size) : letters(picture, size)) +
      (captions && caption.length
        ? `<figcaption>${caption
            .map(
              (line) =>
                `<div style="word-spacing:${Math.min(0, line.spacing)}rem">${captions.html(picture.caption, line)}</div>`
            )
            .join('')}</figcaption>`
        : ''),
    width: captionWidth,
    rows,
  };
}

/** Space between a place and the text above it. */
function gapAbove(
  text: Chunk,
  place: Position,
  { wasSmall, lastHeading }: { wasSmall?: boolean; lastHeading?: ReturnType<typeof headingAt> } = {}
): number {
  const inSection = isSection(text.slugs[0]);
  const starts = startsParagraph(text, place);
  const small = isSmall(text, place);
  if (headingAt(text, place)) return starts ? HEADING_GAP : 0;
  if (lastHeading) return lastHeading === 'title' ? HEADING_GAP : PART_GAP;
  if (startsEntry(text, place)) return inSection ? PART_GAP : ENTRY_GAP;
  if (small !== Boolean(wasSmall)) return inSection ? PART_GAP : SMALL_GAP;
  return inSection && !small && starts ? PARAGRAPH_GAP : 0;
}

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
function endOfStretch(text: Chunk, { chunk, word }: Cursor): Cursor {
  const { words } = text;
  let end = word + STRETCH;
  while (end < words.length && !divides(text, end)) end++;
  return end < words.length
    ? { chunk, word: end, offset: 0, waiting: [] }
    : { chunk: chunk + 1, word: 0, offset: 0, waiting: [] };
}

/**
 * Fills a page with the text from a cursor, or sets a stretch of a smooth text as tall as it needs.
 * A picture stands to the right of the text after it, or across the column when little room is left.
 * One that would not fit above the foot of its column moves to the top of the next, as in the printed
 * book, and its legend waits for it. The lines of a full column spread to end at its foot. A heading
 * moves to the next column with the text below it. When the page has to stop at `end`, the pictures
 * that wait there are left for the page after it.
 */
export function layOutPage(
  chunks: ReadonlyArray<Chunk | undefined>,
  cursor: Cursor,
  page: Grid,
  typesetter: Typesetter,
  end?: Cursor
): Layout {
  let { chunk, word, offset } = cursor;
  const first = chunks[chunk];
  const { isSmooth } = page;
  if (first && isGallery(first)) return layOutPlates(first, cursor, page, typesetter);
  if (first && isSmooth) end ??= endOfStretch(first, cursor);
  const isBeforeEntries = isSection(first?.slugs[0] ?? '');
  const grid = { ...page, columnHeight: page.columnHeight - (isBeforeEntries ? SKIP_LINK : 0) };
  const foot = isSmooth ? Infinity : grid.columnHeight;
  let lines: Line[] = [];
  const pictures: Picture[] = [];
  const waiting: PlacedPicture[] = [];
  const pass = (picture: Picture) => {
    pictures.push(picture);
    if (!end?.waiting.includes(picture)) waiting.push(placePicture(picture, typesetter, grid));
  };
  cursor.waiting.forEach(pass);
  const columns: string[] = [];
  const places: Placed[] = [];
  let tallest = 0;
  for (let column = 0; column < grid.columns; column++) {
    let html = '';
    let y = 0;
    let rows = 0;
    let beside = 0;
    let besideUntil = 0;
    let spread = 0;
    let wasSmall = false;
    let lastHeading: ReturnType<typeof headingAt>;
    const started: Array<Place & { y: number; rows: number }> = [];
    for (;;) {
      const text = chunks[chunk];
      const start = { word, offset };
      const ended =
        !text ||
        (end && isSamePlace({ chunk, ...start }, end)) ||
        (chunk > cursor.chunk && !word && !offset && startsPage(chunks, chunk));
      if (ended) y = Math.max(y, besideUntil);
      const [picture] = waiting;
      if (picture && y >= besideUntil && y + picture.rows * (LINE_HEIGHT + grid.leading) <= foot) {
        waiting.shift();
        pictures.shift();
        const height = picture.rows * (LINE_HEIGHT + grid.leading);
        if (grid.columnWidth - picture.width - PICTURE_GAP < NARROWEST_TEXT - 0.0625) {
          html += `<figure style="height:${picture.rows}lh">${picture.html}</figure>`;
          rows += picture.rows;
          y += height;
          continue;
        }
        html += `<figure class="beside" style="width:${picture.width}rem;height:${picture.rows}lh">${picture.html}</figure>`;
        beside = picture.width + PICTURE_GAP;
        besideUntil = y + height;
        lines = [];
      }
      const waits =
        !ended &&
        y > 0 &&
        startsLegend(text, start) &&
        pictures.some((passed) => passed === text.pictures.get(word - 1)?.[0]);
      const small = !ended && isSmall(text, start);
      const heading = ended ? undefined : headingAt(text, start);
      const isTitle = heading === 'title';
      const inSection = !ended && isSection(text.slugs[0]);
      const smallHeight = inSection ? SECTION_SMALL_LINE_HEIGHT : SMALL_LINE_HEIGHT;
      const lineHeight = small ? smallHeight : isTitle ? TITLE_LINE_HEIGHT : LINE_HEIGHT;
      const gap = ended || (!y && !isTitle) ? 0 : gapAbove(text, start, { wasSmall, lastHeading });
      if (!ended && !lines.length)
        lines = typesetter.lines(
          text,
          start,
          grid.columnWidth,
          Math.max(0, Math.ceil((besideUntil - y - gap) / (lineHeight + grid.leading))),
          grid.columnWidth - beside,
          end?.chunk === chunk ? end : undefined
        );
      const height = Math.max(lineHeight, ended ? 0 : lines[0].height);
      const below = heading && y ? HEADING_FOLLOWERS * (LINE_HEIGHT + grid.leading) : 0;
      if (ended || waits || y + gap + height + grid.leading + below > foot) {
        const share = (foot - Math.max(y, besideUntil)) / rows;
        if (share < MOST_LEADING) spread = share;
        if (y < besideUntil) lines = [];
        break;
      }
      wasSmall = small;
      lastHeading = heading;
      y += gap;
      const starts = startsEntry(text, start);
      if (startsParagraph(text, start)) started.push({ chunk, ...start, y, rows });
      const [line, ...rest] = lines;
      lines = rest;
      const tall = height > lineHeight ? `line-height:calc(${height}rem + var(--leading));` : '';
      const smallName = inSection ? 'small section-small' : 'small';
      const name = small ? smallName : isTitle ? 'heading title-heading' : (heading ?? '');
      const spacing = heading ? Math.min(0, line.spacing) : line.spacing;
      html += `<div${startsParagraph(text, start) ? ` data-${starts ? 'start' : 'paragraph'}="${chunk}-${word}"` : ''}${name && ` class="${name}"`} style="${tall}margin:${gap}rem 0 0 ${line.indent}rem;word-spacing:${spacing}rem">${starts ? bookmarkButton(text, word) : ''}${typesetter.html(text, line)}</div>`;
      for (; word < line.end.word; word++) text.pictures.get(word)?.forEach(pass);
      ({ offset } = line.end);
      if (word === text.words.length) {
        chunk++;
        word = 0;
      }
      rows++;
      y += height + grid.leading;
    }
    if (!html && column) break;
    tallest = Math.max(tallest, y, besideUntil);
    const leading = grid.leading + spread;
    columns.push(
      `<div><div style="--leading:${leading}rem;line-height:${LINE_HEIGHT + leading}rem">${html}</div></div>`
    );
    for (const { y: above, rows: before, ...place } of started)
      places.push({ ...place, column, top: above + before * spread });
  }
  let gapBelow = isBeforeEntries ? SECTION_GAP : ENTRY_GAP;
  if (first && word) gapBelow = gapAbove(first, { word, offset });
  return {
    html: `<div class="columns">${columns.join('')}</div>`,
    places,
    height: tallest + (isSmooth ? gapBelow : 0),
    next: { chunk, word, offset, waiting: pictures },
  };
}

/**
 * Lays out a whole text that is shorter than a page, in columns of about one height. They are as
 * few as leave room above and below them, and tall enough for each picture at its size.
 */
export function layOutWhole(
  chunks: ReadonlyArray<Chunk | undefined>,
  grid: Grid,
  typesetter: Typesetter
): string {
  const start = { chunk: 0, word: 0, offset: 0, waiting: [] };
  const layOut = (columns: number, columnHeight: number) =>
    layOutPage(chunks, start, { ...grid, columns, columnHeight, isSmooth: false }, typesetter);
  const fits = (columns: number, columnHeight: number) =>
    isEnd(layOut(columns, columnHeight).next, chunks);
  const pictures = chunks.flatMap((text) => Array.from(text?.pictures.values() ?? []).flat());
  const rows = pictures.map((picture) => placePicture(picture, typesetter, grid).rows + 1);
  let columns = 1;
  while (columns < grid.columns && !fits(columns, grid.columnHeight * TALLEST_SHARE)) columns++;
  let low = Math.min(grid.columnHeight, Math.max(1, ...rows) * (LINE_HEIGHT + grid.leading));
  let high = grid.columnHeight;
  while (high - low > LINE_HEIGHT / 8) {
    const middle = (low + high) / 2;
    if (fits(columns, middle)) high = middle;
    else low = middle;
  }
  const { html, height } = layOut(columns, high);
  const style = `--columns:${columns};grid-auto-rows:${height}rem`;
  return html.replace('columns"', `columns whole" style="${style}"`);
}

/** The starts of the lines before a place, up to a page of them, or of the chunk to load for them. */
function linesBefore(
  chunks: ReadonlyArray<Chunk | undefined>,
  end: Cursor,
  grid: Grid,
  typesetter: Typesetter
): Cursor[] {
  const mostLines = grid.columns * Math.floor(grid.columnHeight / LINE_HEIGHT);
  let starts: Cursor[] = [];
  let { chunk, word, offset } = end;
  while (starts.length < mostLines && (chunk || word || offset)) {
    if (!word && !offset) {
      if (starts.length && startsPage(chunks, chunk)) break;
      word = chunks[--chunk]?.words.length ?? 0;
    }
    const text = chunks[chunk];
    if (!text) return [{ chunk, word: 0, offset: 0, waiting: [] }];
    let first = offset ? word : word - 1;
    while (!startsParagraph(text, { word: first, offset: 0 })) first--;
    const paragraph = { word: first, offset: 0 };
    const lines = typesetter.lines(text, paragraph, grid.columnWidth, 0, 0, { word, offset });
    const at = chunk;
    starts = [
      ...lines.map(({ start }) => ({
        chunk: at,
        word: start.word,
        offset: start.offset,
        waiting: [],
      })),
      ...starts,
    ];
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

/** Where the stretch or the band that ends at a cursor starts, or the chunk to load for it. */
function startOfStretch(
  chunks: ReadonlyArray<Chunk | undefined>,
  end: Cursor,
  grid: Grid,
  typesetter: Typesetter
): Cursor {
  const chunk = end.word || end.offset ? end.chunk : end.chunk - 1;
  const text = chunks[chunk];
  const start = { chunk, word: 0, offset: 0, waiting: [] };
  if (!text) return start;
  if (isGallery(text))
    return { ...start, offset: (end.offset || lastBand(text, chunk, grid, typesetter) + 1) - 1 };
  let word = (end.word || text.words.length) - STRETCH;
  while (word > 0 && !divides(text, word)) word--;
  return { ...start, word: Math.max(0, word) };
}

/**
 * Finds the earliest line from which the text up to `end` fits on one page. A picture too tall to
 * stand below its own line there gets a page to itself. If the text has not loaded, the result is
 * the start of the chunk to load.
 */
export function startOfPageBefore(
  chunks: ReadonlyArray<Chunk | undefined>,
  end: Cursor,
  grid: Grid,
  typesetter: Typesetter
): Cursor {
  if (grid.isSmooth || isGallery(chunks[end.chunk - (end.offset ? 0 : 1)]))
    return startOfStretch(chunks, end, grid, typesetter);
  const starts = linesBefore(chunks, end, grid, typesetter);
  const layOut = (start: Cursor) => layOutPage(chunks, start, grid, typesetter, end).next;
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
  grid: Grid,
  typesetter: Typesetter
): Cursor {
  const starts = [...linesBefore(chunks, entry, grid, typesetter), entry];
  if (!chunks[starts[0].chunk]) return starts[0];
  const below = (start: Cursor) => {
    const { places } = layOutPage(chunks, start, grid, typesetter);
    const found = places.find((place) => isSamePlace(place, entry));
    return found
      ? (found.column - spot.column) * grid.columnHeight + found.top - spot.top
      : Infinity;
  };
  const above = firstWhere(starts, (start) => below(start) <= 0);
  const [earlier, start] = above ? starts.slice(above - 1) : [starts[0], starts[0]];
  return below(earlier) < -below(start) ? earlier : start;
}
