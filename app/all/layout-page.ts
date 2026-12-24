import { escapeHtml, type Chunk, type Picture, type Position, type Typesetter } from './text';

export const FONT_SIZE = 13;
export const CAPTION_SIZE = 11;
const LINE_HEIGHT = 16;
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
  rows: number;
  lineHeight: number;
  columnWidth: number;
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
  const textHeight = height - HEAD - MARGIN;
  const rows = Math.max(1, Math.floor(textHeight / LINE_HEIGHT));
  return {
    height,
    columns,
    rows,
    lineHeight: textHeight / rows,
    columnWidth: (width - (columns - 1) * COLUMN_GAP) / columns,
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
  const tallest = grid.rows * grid.lineHeight - captionHeight - LINE_HEIGHT;
  width = Math.min(width, (tallest * picture.width) / picture.height);
  const height = (width * picture.height) / picture.width;
  const rows = Math.ceil((height + captionHeight + LINE_HEIGHT / 2) / grid.lineHeight);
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
 * moves to the top of the next, as in the printed book.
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
    let beside = 0;
    let besideUntil = 0;
    for (let row = 0; row < grid.rows;) {
      const [picture] = waiting;
      if (picture && row >= besideUntil && row + picture.rows <= grid.rows) {
        waiting.shift();
        pictures.shift();
        const across = grid.columnWidth - picture.width - PICTURE_GAP < NARROWEST_TEXT - 1;
        const height = picture.rows * grid.lineHeight;
        if (across) {
          html += `<figure style="height:${height}px">${picture.html}</figure>`;
          row += picture.rows;
          continue;
        }
        html += `<figure class="beside" style="top:${row * grid.lineHeight}px;width:${picture.width}px;height:${height}px">${picture.html}</figure>`;
        beside = picture.width + PICTURE_GAP;
        besideUntil = row + picture.rows;
      }
      const text = chunks[chunk];
      if (!text) break;
      const width = grid.columnWidth - (row < besideUntil ? beside : 0);
      const start = { token, offset };
      const { end, slack } = typesetter.line(text, start, width);
      const justified = slack <= WIDEST_SLACK;
      html += `<div${justified ? ` style="word-spacing:${slack.toFixed(3)}px"` : ''}>${typesetter.html(text, start, end)}</div>`;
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
      row++;
    }
    columns.push(html);
  }
  return { columns, next: { chunk, token, offset, waiting: pictures } };
}
