import { hrefOf, isPlate } from './format';
import type { Cursor, Grid, Place, Spot } from './layout-page';
import {
  engraving,
  PICTURE_SCALE,
  startsParagraph,
  type Chunk,
  type Line,
  type Picture,
  type Position,
  type Typesetter,
} from './text';

/** Sizes in rems. */
const NARROW_PAGE = 34;
/** Rems for each pixel of a picture, which is smaller on a narrow page. */
const SCALE = 0.6 / 16;
const NARROW_SCALE = 0.5 / 16;
const NARROWEST_CAPTION = 5.25;
const NARROWEST_CAPTION_ON_NARROW_PAGE = 4.375;
const CAPTION_LINE_HEIGHT = 0.8125;
const CAPTION_GAP = 0.1875;
const COLUMN_GAP = 1.125;
const ROW_GAP = 1;
/** The heights of the title of the gallery, by how many lines it takes. */
const TITLE_HEIGHTS = [3.625, 5.5];
const ONE_LINE_TITLE = 47.5;
const SUBJECT_HEIGHT = 7.125;
const SUBJECT_GAP = 2.5;
/** The picture over the name of a subject. */
const ORNAMENT_WIDTH = 7.5;
const ORNAMENT_HEIGHT = 3.625;
/** Room for pictures that a subject needs below its name. */
const SUBJECT_ROOM = 11.25;
/** More pictures than any page has room for. */
const MOST_PICTURES = 160;
/** How many of the next pictures may stand before their turn, to leave less room between them. */
const LOOKAHEAD = 14;
/** Rems of room left beside a picture that are as bad as standing one place before its turn. */
const TURN_COST = 0.875;
const MOST_SPARE = 5.625;
/** How far apart two pictures stand before one of them limits where the other can move. */
const NEAR = 0.375;

interface Plate extends Position {
  picture: Picture;
  href: string;
  caption: string;
  width: number;
  height: number;
  imageWidth: number;
}

interface PlacedPlate extends Plate {
  x: number;
  y: number;
}

function imageHtml(picture: Picture, width: number): string {
  const height = (width * picture.height) / picture.width;
  return engraving(picture, `width:${width}rem;height:${height}rem`);
}

/** The words from one place to another without line breaks. */
function run(typesetter: Typesetter, text: Chunk, from: number, to: number): string {
  const line = { spacing: 0, indent: 0, authorGap: 0, height: 0 };
  return typesetter.html(text, {
    ...line,
    start: { word: from, offset: 0 },
    end: { word: to, offset: 0 },
  });
}

/** The width of the longest word, whose parts can differ in style. */
function longestWord({ words, before }: Chunk): number {
  let longest = 0;
  let width = 0;
  for (const [i, word] of words.entries()) {
    width = (before[i] === 'nothing' ? width : 0) + word.width;
    longest = Math.max(longest, width);
  }
  return longest;
}

/** The lines of a caption, made as even as they can be without adding one, like `text-wrap: balance`. */
function balancedLines(captions: Typesetter, caption: Chunk, widest: number): Line[] {
  const linesIn = (width: number) => captions.lines(caption, { word: 0, offset: 0 }, width);
  let lines = linesIn(widest);
  let low = lines.length > 1 ? longestWord(caption) : widest;
  let high = widest;
  while (high - low > 0.0625) {
    const middle = (low + high) / 2;
    const narrower = linesIn(middle);
    if (
      narrower.length === lines.length &&
      narrower.every(({ spacing, end }) => spacing >= 0 && !end.offset)
    ) {
      lines = narrower;
      high = middle;
    } else low = middle;
  }
  return lines;
}

/** Sizes a picture and its caption for a page. */
function measure(text: Chunk, entry: number, page: Grid, captions: Typesetter): Plate {
  const word = text.entries[entry];
  const [picture] = text.pictures.get((text.entries[entry + 1] ?? text.words.length) - 1) ?? [];
  const isNarrow = page.platesWidth < NARROW_PAGE;
  const tallest =
    page.columnHeight - TITLE_HEIGHTS[isNarrow ? 1 : 0] - SUBJECT_HEIGHT - 3 * CAPTION_LINE_HEIGHT;
  const scale = Math.min(
    isNarrow ? NARROW_SCALE : SCALE,
    page.platesWidth / picture.width,
    tallest / picture.height
  );
  const imageWidth = picture.width * scale;
  const width = Math.max(
    imageWidth,
    isNarrow ? NARROWEST_CAPTION_ON_NARROW_PAGE : NARROWEST_CAPTION,
    longestWord(picture.caption)
  );
  const lines = balancedLines(captions, picture.caption, width);
  return {
    word,
    offset: 0,
    picture,
    href: hrefOf(text.links.get(word) ?? ''),
    caption: lines
      .map(
        (line) =>
          `<div style="word-spacing:${Math.min(0, line.spacing)}rem">${captions.html(picture.caption, line)}</div>`
      )
      .join(''),
    width,
    height: picture.height * scale + CAPTION_GAP + lines.length * CAPTION_LINE_HEIGHT,
    imageWidth,
  };
}

/**
 * Sets pictures where the column is emptiest, in nearly their order, as the printed pages do.
 * Returns nothing if they don't all fit.
 */
function pack(
  plates: ReadonlyArray<Plate>,
  width: number,
  height: number
): PlacedPlate[] | undefined {
  const rest = [...plates];
  const placed: PlacedPlate[] = [];
  /** The foot of what stands on each stretch of the page, from left to right. */
  let feet = [{ x: 0, width, y: 0 }];
  while (rest.length) {
    const highest = feet.reduce((best, foot) => (foot.y < best.y ? foot : best));
    const at = feet.indexOf(highest);
    const { x, y } = highest;
    const left = x ? COLUMN_GAP : 0;
    const top = y ? ROW_GAP : 0;
    let next = -1;
    let least = Infinity;
    for (const [turn, plate] of rest.slice(0, LOOKAHEAD).entries()) {
      const spare = highest.width - plate.width - left;
      const cost = turn * TURN_COST + Math.min(spare, MOST_SPARE);
      if (spare < 0 || y + top + plate.height > height || cost >= least) continue;
      next = turn;
      least = cost;
    }
    if (next >= 0) {
      const [plate] = rest.splice(next, 1);
      const taken = left + plate.width;
      placed.push({ ...plate, x: x + left, y: y + top });
      feet.splice(
        at,
        1,
        { x, width: taken, y: y + top + plate.height },
        { x: x + taken, width: highest.width - taken, y }
      );
    } else {
      const beside = [feet[at - 1], feet[at + 1]].filter(Boolean);
      if (!beside.length) return undefined;
      highest.y = Math.min(...beside.map((foot) => foot.y));
    }
    feet = feet.reduce<typeof feet>((joined, foot) => {
      const last = joined.at(-1);
      if (last?.y === foot.y) last.width += foot.width;
      else if (foot.width > 0) joined.push({ ...foot });
      return joined;
    }, []);
  }
  return placed;
}

/** The most of the first pictures that fit together. */
function countFitting(plates: ReadonlyArray<Plate>, width: number, height: number): number {
  let most = 0;
  let above = plates.length + 1;
  while (above - most > 1) {
    const count = (most + above) >> 1;
    if (pack(plates.slice(0, count), width, height)) most = count;
    else above = count;
  }
  return most;
}

/** The least height that all the pictures fit in. */
function shortest(plates: ReadonlyArray<Plate>, width: number, height: number): number {
  let low = 0;
  let high = height;
  while (high - low > 0.125) {
    const middle = (low + high) / 2;
    if (pack(plates, width, middle)) high = middle;
    else low = middle;
  }
  return high;
}

/** Shares the room left over around the pictures. */
function spread(plates: PlacedPlate[], width: number, height: number): PlacedPlate[] {
  for (let round = 0; round < 24; round++)
    for (const plate of plates) {
      const others = plates.filter((other) => other !== plate);
      const across = others.filter(
        ({ y, height: tall }) => y < plate.y + plate.height + NEAR && plate.y < y + tall + NEAR
      );
      const left = across.filter(({ x }) => x < plate.x).map((other) => other.x + other.width);
      const right = across.filter(({ x }) => x > plate.x).map(({ x }) => x);
      const start = Math.max(0, ...left);
      const beside = Math.min(width, ...right) - start - plate.width;
      if (beside >= 0) plate.x = start + beside / 2;
      const along = others.filter(
        ({ x, width: wide }) => x < plate.x + plate.width + NEAR && plate.x < x + wide + NEAR
      );
      const above = along.filter(({ y }) => y < plate.y).map((other) => other.y + other.height);
      const below = along.filter(({ y }) => y > plate.y).map(({ y }) => y);
      const top = Math.max(0, ...above);
      const spare = Math.min(height, ...below) - top - plate.height;
      if (spare < 0) continue;
      if (!above.length) plate.y = Math.min(plate.y, spare);
      else if (below.length) plate.y = top + spare / 2;
      else plate.y = top + Math.min(spare, Math.max(ROW_GAP, Math.min(spare / 2, 1.625)));
    }
  return plates;
}

function subjectHtml(typesetter: Typesetter, text: Chunk, chunk: number, top: number): string {
  const [picture] = text.pictures.get(text.entries[1] - 1) ?? [];
  const name = run(typesetter, text, 0, text.entries[1]);
  const scale = Math.min(ORNAMENT_WIDTH / picture.width, ORNAMENT_HEIGHT / picture.height);
  const ornament = `<div aria-hidden="true">${imageHtml(picture, picture.width * scale)}</div>`;
  return `<h2 data-start="${chunk}-0" style="top:${top}rem">${ornament}<span>${name}</span></h2>`;
}

/**
 * Fills a page with pictures from a cursor, or those up to `end`. A subject follows the one before
 * it, unless little room is left or a page of its own would show it whole.
 */
export function layOutPlates(
  chunks: ReadonlyArray<Chunk | undefined>,
  cursor: Cursor,
  page: Grid,
  typesetter: Typesetter,
  end?: Cursor
): { html: string; paragraphs: Array<Place & Spot>; next: Cursor } {
  const { columnHeight, platesWidth } = page;
  let { chunk, word } = cursor;
  let html = '';
  let y = 0;
  /** Whether a subject already stands on the page. */
  let isStarted = false;
  for (;;) {
    const text = chunks[chunk];
    if (!text || !typesetter.captions || (chunk === end?.chunk && word === end.word)) break;
    if (!isPlate(text.slugs[0])) {
      const name = run(typesetter, text, 0, text.words.length);
      html += `<h1 data-start="${chunk}-0">${name}</h1>`;
      y = TITLE_HEIGHTS[platesWidth < ONE_LINE_TITLE ? 1 : 0];
      chunk++;
      continue;
    }
    const { captions } = typesetter;
    const { entries } = text;
    const isWhole = !word;
    const first = Math.max(1, entries.indexOf(word));
    const last = chunk === end?.chunk ? entries.indexOf(end.word) : entries.length;
    const plates = entries
      .slice(first, Math.min(last, first + MOST_PICTURES))
      .map((_, index) => measure(text, first + index, page, captions));
    const above = isWhole ? (isStarted ? SUBJECT_GAP : 0) + SUBJECT_HEIGHT : 0;
    const room = columnHeight - y - above;
    let count = countFitting(plates, platesWidth, room);
    if (isStarted) {
      const wouldFit = () => countFitting(plates, platesWidth, columnHeight - SUBJECT_HEIGHT);
      const isShort = room < columnHeight / 2 && count < plates.length;
      if (room < SUBJECT_ROOM || (isShort && wouldFit() === plates.length)) break;
    }
    if (isWhole) html += subjectHtml(typesetter, text, chunk, y + above - SUBJECT_HEIGHT);
    y += above;
    if (!isStarted) count = Math.max(count, Math.min(1, plates.length));
    isStarted = true;
    const shown = plates.slice(0, count);
    const isDone = first + count === entries.length;
    const height = isDone ? shortest(shown, platesWidth, room) : room;
    for (const plate of spread(
      pack(shown, platesWidth, height) ?? shown.map((only) => ({ ...only, x: 0, y: 0 })),
      platesWidth,
      height
    ))
      html +=
        `<a href="${plate.href}" data-start="${chunk}-${plate.word}" style="left:${plate.x}rem;top:${y + plate.y}rem;width:${plate.width}rem">` +
        `<figure>${imageHtml(plate.picture, plate.imageWidth)}<figcaption>${plate.caption}</figcaption></figure></a>`;
    y += height;
    if (!isDone) {
      word = entries[first + count];
      break;
    }
    chunk++;
    word = 0;
  }
  return {
    html: `<article class="plates" style="height:${columnHeight}rem">${html}</article>`,
    paragraphs: [],
    next: { chunk, word, offset: 0, waiting: [] },
  };
}

/** The pictures and headings before a place, more than a page of them, or the chunk to load for them. */
export function platesBefore(chunks: ReadonlyArray<Chunk | undefined>, end: Cursor): Cursor[] {
  let starts: Cursor[] = [];
  let { chunk, word } = end;
  while (starts.length < MOST_PICTURES) {
    if (!word) {
      const [slug] = chunks[chunk]?.slugs ?? [];
      if (slug && !isPlate(slug)) break;
      word = chunks[--chunk]?.words.length ?? 0;
    }
    const text = chunks[chunk];
    if (!text) return [{ chunk, word: 0, offset: 0, waiting: [] }];
    const before = text.entries.filter((entry) => entry < word);
    const at = chunk;
    starts = [
      ...before.map((entry) => ({ chunk: at, word: entry, offset: 0, waiting: [] })),
      ...starts,
    ];
    word = 0;
  }
  return starts;
}

/** The start of the page to open for a picture: its subject if they stand together, or else the picture. */
export function startOfPlates(
  chunks: ReadonlyArray<Chunk | undefined>,
  place: Cursor,
  page: Grid,
  typesetter: Typesetter
): Cursor {
  const subject = { ...place, word: 0 };
  const { next } = layOutPlates(chunks, subject, page, typesetter);
  return next.chunk > place.chunk || next.word > place.word ? subject : place;
}

/** The words of a picture's paragraphs: its entry, and its whole caption if the page shows a shorter one. */
function paragraphsAt(text: Chunk, word: number): Array<[start: number, end: number]> {
  const end = text.entries[text.entries.indexOf(word) + 1] ?? text.words.length;
  const starts = Array.from(text.words.keys()).filter(
    (at) => at >= word && at < end && startsParagraph(text, { word: at, offset: 0 })
  );
  return starts.map((start, i) => [start, starts[i + 1] ?? end]);
}

/** What stands beside a picture of the gallery. */
export function noteHtml(typesetter: Typesetter, text: Chunk, word: number): string {
  return paragraphsAt(text, word)
    .map(([start, end]) => `<p>${run(typesetter, text, start, end)}</p>`)
    .join('');
}

/** A picture with its whole caption, as a link to its place in the gallery. */
export function plateHtml(typesetter: Typesetter, text: Chunk, slug: string): string {
  const paragraphs = paragraphsAt(text, text.entries[text.slugs.indexOf(slug)]);
  const [, caption] = paragraphs;
  const [, end] = paragraphs[paragraphs.length - 1];
  const [picture] = text.pictures.get(end - 1) ?? [];
  const { captions } = typesetter;
  if (!picture || !captions) return '';
  const words = caption
    ? run(typesetter, text, ...caption)
    : run(captions, picture.caption, 0, picture.caption.words.length);
  return (
    `<a href="${hrefOf(slug)}"><figure>` +
    imageHtml(picture, picture.width * PICTURE_SCALE) +
    `<figcaption>${words}</figcaption></figure></a>`
  );
}
