import {
  escapeHtml,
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
export const INDENT = 0.8125;
/** Space above each headword. */
const ENTRY_GAP = 0.25;
const LINE_HEIGHT = 1;
const CAPTION_LINE_HEIGHT = 0.8125;
const MIN_COLUMN = 19.5;
const COLUMN_GAP = 2.25;
const MARGIN = 1;
const HEAD = 1.5;
const PICTURE_GAP = 0.75;
const NARROWEST_CAPTION = 6;
const NARROWEST_TEXT = 8.5;

/** Rems for each pixel of a picture, in proportion to the smaller type. */
const PICTURE_SCALE = 0.75 / 16;
/** Pictures shrink to this scale at most to leave room for text beside them. */
const SMALLEST_PICTURE_SCALE = 0.5 / 16;

export interface Grid {
  columns: number;
  columnWidth: number;
  columnHeight: number;
}

export interface Cursor extends Position {
  chunk: number;
  /** Pictures passed in the text that did not fit in its column. */
  waiting: ReadonlyArray<Picture>;
}

interface PlacedPicture {
  html: string;
  width: number;
  rows: number;
}

/** Divides a window into as many columns as fit. */
export function pageGrid(windowWidth: number, windowHeight: number): Grid {
  const width = windowWidth - 2 * MARGIN;
  const columns = Math.max(1, Math.floor((width + COLUMN_GAP) / (MIN_COLUMN + COLUMN_GAP)));
  return {
    columns,
    columnWidth: (width - (columns - 1) * COLUMN_GAP) / columns,
    columnHeight: Math.max(LINE_HEIGHT, windowHeight - HEAD - MARGIN),
  };
}

function placePicture(picture: Picture, captions: Typesetter, grid: Grid): PlacedPicture {
  const besideText = grid.columnWidth - NARROWEST_TEXT - PICTURE_GAP;
  const scaled = picture.width * PICTURE_SCALE;
  let width =
    scaled > besideText && picture.width * SMALLEST_PICTURE_SCALE <= besideText
      ? besideText
      : Math.min(scaled, grid.columnWidth);
  const captionWidth = Math.max(width, NARROWEST_CAPTION);
  const caption = picture.caption.words.length
    ? captions.lines(picture.caption, { word: 0, offset: 0 }, captionWidth)
    : [];
  const captionHeight = caption.length * CAPTION_LINE_HEIGHT;
  const tallest = grid.columnHeight - captionHeight - LINE_HEIGHT;
  width = Math.min(width, (tallest * picture.width) / picture.height);
  const height = (width * picture.height) / picture.width;
  const rows = Math.ceil((height + captionHeight + LINE_HEIGHT / 2) / LINE_HEIGHT);
  return {
    html:
      `<img class="dark:opacity-85 dark:invert" src="${picture.file}" alt="${escapeHtml(picture.description)}" style="width:${width}rem;height:${height}rem">` +
      (caption.length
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

/**
 * Fills a page with the text from a cursor. A picture stands to the right of the text after it, or
 * across the column when little room is left. One that would not fit above the foot of its column
 * moves to the top of the next, as in the printed book. The lines of a full column spread to end at
 * its foot.
 */
export function layOutPage(
  chunks: ReadonlyArray<Chunk | undefined>,
  cursor: Cursor,
  grid: Grid,
  typesetter: Typesetter,
  captions: Typesetter
): { columns: string[]; next: Cursor } {
  let { chunk, word, offset } = cursor;
  let lines: Line[] = [];
  const waiting = cursor.waiting.map((picture) => placePicture(picture, captions, grid));
  const pictures = [...cursor.waiting];
  const columns: string[] = [];
  for (let column = 0; column < grid.columns; column++) {
    let html = '';
    let y = 0;
    let rows = 0;
    let beside = 0;
    let besideUntil = 0;
    let lineHeight = LINE_HEIGHT;
    for (;;) {
      const [picture] = waiting;
      if (picture && y >= besideUntil && y + picture.rows * LINE_HEIGHT <= grid.columnHeight) {
        waiting.shift();
        pictures.shift();
        const height = picture.rows * LINE_HEIGHT;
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
      const text = chunks[chunk];
      if (!text) break;
      const start = { word, offset };
      const gap = y && startsParagraph(text, start) ? ENTRY_GAP : 0;
      if (y + gap + LINE_HEIGHT > grid.columnHeight) {
        lineHeight += (grid.columnHeight - Math.max(y, besideUntil)) / rows;
        break;
      }
      y += gap;
      if (!lines.length)
        lines = typesetter.lines(
          text,
          start,
          grid.columnWidth,
          Math.max(0, Math.ceil((besideUntil - y) / LINE_HEIGHT)),
          grid.columnWidth - beside
        );
      const [line, ...rest] = lines;
      lines = rest;
      html += `<div style="margin:${gap}rem 0 0 ${line.indent}rem;word-spacing:${line.spacing}rem">${typesetter.html(text, line)}</div>`;
      for (; word < line.end.word; word++)
        for (const passed of text.pictures.get(word) ?? []) {
          pictures.push(passed);
          waiting.push(placePicture(passed, captions, grid));
        }
      ({ offset } = line.end);
      if (word === text.words.length) {
        chunk++;
        word = 0;
      }
      rows++;
      y += LINE_HEIGHT;
    }
    columns.push(`<div style="line-height:${lineHeight}rem">${html}</div>`);
  }
  return { columns, next: { chunk, word, offset, waiting: pictures } };
}
