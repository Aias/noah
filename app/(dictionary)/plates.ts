import { ACCENT, hrefOf, isPlate, ITALIC, STYLE_BASE } from './format';
import type { Cursor, Grid, Layout, Place, Placed } from './layout-page';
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
/** The heights of the title of the gallery with the room around it, by how many lines it takes. */
const TITLE_HEIGHTS = [5.125, 7];
const ONE_LINE_TITLE = 47.5;
const SUBJECT_HEIGHT = 7.625;
/** Room below the last pictures of a subject. */
const SUBJECT_GAP = 2.5;
/** The picture over the name of a subject. */
const ORNAMENT_WIDTH = 7.5;
const ORNAMENT_HEIGHT = 3.625;
/** How many of the next pictures may stand before their turn, to leave less room between them. */
const LOOKAHEAD = 14;
/** Rems of room left beside a picture that are as bad as standing one place before its turn. */
const TURN_COST = 0.875;
const MOST_SPARE = 5.625;
/** How far apart two pictures stand before one of them limits where the other can move. */
const NEAR = 0.375;
/** No empty part of the page is as tall as this. */
const FAR = 40;
/** A subject is drawn in bands of this height, so that only the pictures near the reader load. */
const BAND = 60;

/** What stands after the caption of a picture that is only in the Appendix, as the book abbreviates it. */
const APPENDIX = ` ${String.fromCharCode(STYLE_BASE + (ITALIC | ACCENT))}[App.]`;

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

/** Sizes a picture and its caption, which fit in the window together. */
function measure(text: Chunk, entry: number, page: Grid, captions: Typesetter): Plate {
  const word = text.entries[entry];
  const [picture] = text.pictures.get((text.entries[entry + 1] ?? text.words.length) - 1) ?? [];
  const caption = picture.isInAppendix
    ? captions.read(picture.caption.text + APPENDIX)
    : picture.caption;
  const isNarrow = page.platesWidth < NARROW_PAGE;
  const scale = Math.min(
    isNarrow ? NARROW_SCALE : SCALE,
    page.platesWidth / picture.width,
    (page.columnHeight - 3 * CAPTION_LINE_HEIGHT) / picture.height
  );
  const imageWidth = picture.width * scale;
  const width = Math.min(
    page.platesWidth,
    Math.max(
      imageWidth,
      isNarrow ? NARROWEST_CAPTION_ON_NARROW_PAGE : NARROWEST_CAPTION,
      longestWord(caption)
    )
  );
  const lines = balancedLines(captions, caption, width);
  return {
    word,
    offset: 0,
    picture,
    href: hrefOf(text.links.get(word) ?? ''),
    caption: lines
      .map(
        (line) =>
          `<div style="word-spacing:${Math.min(0, line.spacing)}rem">${captions.html(caption, line)}</div>`
      )
      .join(''),
    width,
    height: picture.height * scale + CAPTION_GAP + lines.length * CAPTION_LINE_HEIGHT,
    imageWidth,
  };
}

/** Sets pictures where the column is emptiest, in nearly their order, as the printed pages do. */
function pack(plates: ReadonlyArray<Plate>, width: number): PlacedPlate[] {
  const rest = [...plates];
  const placed: PlacedPlate[] = [];
  /** The foot of what stands on each stretch of the page, from left to right. */
  let feet = [{ x: 0, width, y: 0 }];
  while (rest.length) {
    const highest = feet.reduce((best, foot) => (foot.y < best.y ? foot : best));
    const at = feet.indexOf(highest);
    const { x, y } = highest;
    const left = x ? COLUMN_GAP : 0;
    let next = feet.length > 1 ? -1 : 0;
    let least = Infinity;
    for (const [turn, plate] of rest.slice(0, LOOKAHEAD).entries()) {
      const spare = highest.width - plate.width - left;
      const cost = turn * TURN_COST + Math.min(spare, MOST_SPARE);
      if (spare < 0 || cost >= least) continue;
      next = turn;
      least = cost;
    }
    if (next >= 0) {
      const [plate] = rest.splice(next, 1);
      const taken = left + plate.width;
      const top = y ? y + ROW_GAP : 0;
      placed.push({ ...plate, x: x + left, y: top });
      feet.splice(
        at,
        1,
        { x, width: taken, y: top + plate.height },
        { x: x + taken, width: highest.width - taken, y }
      );
    } else {
      const beside = [feet[at - 1], feet[at + 1]].filter(Boolean);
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

/** Shares the room left over around the pictures. */
function spread(plates: PlacedPlate[], width: number): PlacedPlate[] {
  const height = Math.max(...plates.map((plate) => plate.y + plate.height));
  const around = plates.map((plate) => ({
    plate,
    others: plates.filter(
      (other) => other !== plate && Math.abs(other.y - plate.y) < other.height + FAR
    ),
  }));
  for (let round = 0; round < 24; round++)
    for (const { plate, others } of around) {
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

function subjectHtml(typesetter: Typesetter, text: Chunk, chunk: number): string {
  const [picture] = text.pictures.get(text.entries[1] - 1) ?? [];
  const name = run(typesetter, text, 0, text.entries[1]);
  const scale = Math.min(ORNAMENT_WIDTH / picture.width, ORNAMENT_HEIGHT / picture.height);
  const ornament = `<div aria-hidden="true">${imageHtml(picture, picture.width * scale)}</div>`;
  return `<h2 data-start="${chunk}-0">${ornament}<span>${name}</span></h2>`;
}

/** A subject with its pictures where they stand, or the title of the gallery. */
interface Subject {
  plates: Array<PlacedPlate & Placed & { height: number }>;
  height: number;
  /** The page that it was set for. */
  page: Grid;
}

const subjects = new WeakMap<Chunk, Subject>();

/** Sets the pictures of a subject once for each size of the window. */
function subjectAt(text: Chunk, chunk: number, page: Grid, typesetter: Typesetter): Subject {
  const known = subjects.get(text);
  if (known?.page === page) return known;
  const { platesWidth } = page;
  const { captions } = typesetter;
  let plates: Subject['plates'] = [];
  let height = TITLE_HEIGHTS[platesWidth < ONE_LINE_TITLE ? 1 : 0];
  if (captions && isPlate(text.slugs[0])) {
    const [, ...entries] = text.entries.keys();
    const measured = entries.map((entry) => measure(text, entry, page, captions));
    plates = spread(pack(measured, platesWidth), platesWidth)
      .map((plate) => ({ ...plate, chunk, column: 0, top: SUBJECT_HEIGHT + plate.y }))
      .sort((a, b) => a.top - b.top);
    height = SUBJECT_GAP + Math.max(...plates.map((plate) => plate.top + plate.height));
  }
  const subject = { plates, height, page };
  subjects.set(text, subject);
  return subject;
}

/** Sets a band of a subject, whose number is the offset of the cursor. */
export function layOutPlates(
  text: Chunk,
  { chunk, offset: band }: Cursor,
  page: Grid,
  typesetter: Typesetter
): Layout {
  const { plates, height } = subjectAt(text, chunk, page, typesetter);
  const above = band * BAND;
  const isLast = above + BAND >= height;
  const places = plates
    .filter(({ top }) => top >= above && (isLast || top < above + BAND))
    .map((plate) => ({ ...plate, top: plate.top - above }));
  const title = isPlate(text.slugs[0])
    ? subjectHtml(typesetter, text, chunk)
    : `<h1 data-start="${chunk}-0">${run(typesetter, text, 0, text.words.length)}</h1>`;
  const pictures = places.map(
    ({ href, word, x, top, width, picture, imageWidth, caption }) =>
      `<a href="${href}" data-start="${chunk}-${word}" style="left:${x}rem;top:${top}rem;width:${width}rem">` +
      `<figure>${imageHtml(picture, imageWidth)}<figcaption>${caption}</figcaption></figure></a>`
  );
  const next = isLast ? { chunk: chunk + 1, offset: 0 } : { chunk, offset: band + 1 };
  return {
    html: `<article class="plates">${band ? '' : title}${pictures.join('')}</article>`,
    places: band ? places : [{ chunk, word: 0, offset: 0, column: 0, top: 0 }, ...places],
    height: isLast ? height - above : BAND,
    next: { ...next, word: 0, waiting: [] },
  };
}

/** The number of the last band of a subject. */
export function lastBand(text: Chunk, chunk: number, page: Grid, typesetter: Typesetter): number {
  return Math.ceil(subjectAt(text, chunk, page, typesetter).height / BAND) - 1;
}

/** The band to start with for a picture to stand in the middle of the window, and rems of it above that. */
export function bandAround(
  text: Chunk,
  { chunk, word }: Place,
  page: Grid,
  typesetter: Typesetter
): { band: number; above: number } {
  const { plates } = subjectAt(text, chunk, page, typesetter);
  const { top = 0, height = 0 } = plates.find((plate) => plate.word === word) ?? {};
  const above = word ? Math.max(0, top + (height - page.columnHeight) / 2) : 0;
  const band = Math.floor(above / BAND);
  return { band, above: above - band * BAND };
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
