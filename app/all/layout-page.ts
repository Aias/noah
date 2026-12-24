import {
  escapeHtml,
  startsParagraph,
  type Chunk,
  type Picture,
  type Position,
  type Typesetter,
} from './text';

export const FONT_SIZE = 13;
export const CAPTION_SIZE = 11;
const LINE_HEIGHT = 16;
/** Space above each headword. */
const ENTRY_GAP = 4;
const CAPTION_LINE_HEIGHT = 13;
const MIN_COLUMN = 288;
const COLUMN_GAP = 20;
const MARGIN = 16;
const HEAD = 24;

/** Pictures in proportion to the smaller type. */
const PICTURE_SCALE = 0.75;
/** Pictures shrink to this scale at most to leave room for text beside them. */
const SMALLEST_PICTURE_SCALE = 0.5;
const PICTURE_GAP = 12;
const NARROWEST_CAPTION = 96;
const NARROWEST_TEXT = 136;
/** Lines that would need wider gaps than this between words end where their text ends. */
const WIDEST_SLACK = 11;

export interface Grid {
  height: number;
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

export function pageGrid(windowWidth: number, height: number): Grid {
  const width = windowWidth - 2 * MARGIN;
  const columns = Math.max(1, Math.floor((width + COLUMN_GAP) / (MIN_COLUMN + COLUMN_GAP)));
  return {
    height,
    columns,
    columnWidth: (width - (columns - 1) * COLUMN_GAP) / columns,
    columnHeight: Math.max(LINE_HEIGHT, height - HEAD - MARGIN),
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
  const caption = captions.lines(picture.caption, captionWidth);
  const captionHeight = caption.length * CAPTION_LINE_HEIGHT;
  const tallest = grid.columnHeight - captionHeight - LINE_HEIGHT;
  width = Math.min(width, (tallest * picture.width) / picture.height);
  const height = (width * picture.height) / picture.width;
  const rows = Math.ceil((height + captionHeight + LINE_HEIGHT / 2) / LINE_HEIGHT);
  return {
    html:
      `<img class="dark:opacity-85 dark:invert" src="${picture.file}" alt="${escapeHtml(picture.description)}" width="${Math.round(width)}" height="${Math.round(height)}">` +
      (caption.length
        ? `<figcaption>${caption.map((line) => `<div>${line}</div>`).join('')}</figcaption>`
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
  let { chunk, token, offset } = cursor;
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
        if (grid.columnWidth - picture.width - PICTURE_GAP < NARROWEST_TEXT - 1) {
          html += `<figure style="height:${picture.rows}lh">${picture.html}</figure>`;
          rows += picture.rows;
          y += height;
          continue;
        }
        html += `<figure class="beside" style="width:${picture.width}px;height:${picture.rows}lh">${picture.html}</figure>`;
        beside = picture.width + PICTURE_GAP;
        besideUntil = y + height;
      }
      const text = chunks[chunk];
      if (!text) break;
      const start = { token, offset };
      const gap = y && startsParagraph(text, start) ? ENTRY_GAP : 0;
      if (y + gap + LINE_HEIGHT > grid.columnHeight) {
        lineHeight += (grid.columnHeight - y) / rows;
        break;
      }
      y += gap;
      const width = grid.columnWidth - (y < besideUntil ? beside : 0);
      const { end, slack } = typesetter.line(text, start, width);
      const spacing = slack <= WIDEST_SLACK ? `;word-spacing:${slack.toFixed(3)}px` : '';
      html += `<div style="margin-top:${gap}px${spacing}">${typesetter.html(text, start, end)}</div>`;
      for (; token < end.token; token++)
        for (const passed of text.pictures.get(token) ?? []) {
          pictures.push(passed);
          waiting.push(placePicture(passed, captions, grid));
        }
      ({ offset } = end);
      if (token === text.tokens.length) {
        chunk++;
        token = 0;
      }
      rows++;
      y += LINE_HEIGHT;
    }
    columns.push(`<div style="line-height:${lineHeight}px">${html}</div>`);
  }
  return { columns, next: { chunk, token, offset, waiting: pictures } };
}
