import { BOOKMARK_PATH, HEADWORD } from './bookmarks';
import {
  headingAt,
  headwordAt,
  isGallery,
  isSmall,
  startsEntry,
  startsLegend,
  startsPage,
  startsParagraph,
  type Chunk,
  type Line,
  type Picture,
} from './chunk';
import { NARROWEST_TEXT, PICTURE_GAP, placePicture, type PlacedPicture } from './column-picture';
import { isSection } from './format';
import { lineHtml } from './line-html';
import { LINE_HEIGHT, type Grid } from './page-grid';
import {
  FIRST,
  isEnd,
  isSamePlace,
  type Cursor,
  type Layout,
  type Place,
  type Placed,
  type Position,
} from './place';
import { layOutPlates } from './plates';
import { endOfStretch } from './stretch';

/** Rems of space above each headword. */
const ENTRY_GAP = 0.25;
/** Space above a heading, and around the title of a section. */
const HEADING_GAP = 0.75;
/** Space between two sections that don't start on pages of their own. */
const SECTION_GAP = 3;
const TITLE_LINE_HEIGHT = 1.625;
const SMALL_LINE_HEIGHT = 0.875;
/** The height of a line of verse, a note or a table in the sections before the entries. */
const SECTION_SMALL_LINE_HEIGHT = 0.9375;
/** Space between text and the smaller type of a quotation or a note. */
const SMALL_GAP = 0.125;
/** Space between paragraphs of a section, and around its verse, its tables and its numbered parts. */
const PARAGRAPH_GAP = 0.25;
const PART_GAP = 0.5;
/** Room above the foot of a section's pages for the link that skips to the entries. */
const SKIP_LINK = 2.25;
/** Lines that a heading needs below it in its column. */
const HEADING_FOLLOWERS = 3;
/** What each line of a column may gain in height to end at its foot. */
const MOST_LEADING = 0.15;
/** How much of the height of a page a short text fills before it takes another column. */
const TALLEST_SHARE = 0.6;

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
  end?: Cursor
): Layout {
  let { chunk, word, offset } = cursor;
  const first = chunks[chunk];
  const { isSmooth } = page;
  if (first && isGallery(first)) return layOutPlates(first, cursor, page);
  if (first && isSmooth) end ??= endOfStretch(first, cursor);
  const isBeforeEntries = isSection(first?.slugs[0] ?? '');
  const grid = { ...page, columnHeight: page.columnHeight - (isBeforeEntries ? SKIP_LINK : 0) };
  const foot = isSmooth ? Infinity : grid.columnHeight;
  let lines: Line[] = [];
  const pictures: Picture[] = [];
  const waiting: PlacedPicture[] = [];
  const pass = (picture: Picture) => {
    pictures.push(picture);
    if (!end?.waiting.includes(picture)) waiting.push(placePicture(picture, grid));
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
        lines = grid.typesetter.lines(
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
      html += `<div${startsParagraph(text, start) ? ` data-${starts ? 'start' : 'paragraph'}="${chunk}-${word}"` : ''}${name && ` class="${name}"`} style="${tall}margin:${gap}rem 0 0 ${line.indent}rem;word-spacing:${spacing}rem">${starts ? bookmarkButton(text, word) : ''}${lineHtml(text, line)}</div>`;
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
export function layOutWhole(chunks: ReadonlyArray<Chunk | undefined>, grid: Grid): string {
  const layOut = (columns: number, columnHeight: number) =>
    layOutPage(chunks, FIRST, { ...grid, columns, columnHeight, isSmooth: false });
  const fits = (columns: number, columnHeight: number) =>
    isEnd(layOut(columns, columnHeight).next, chunks);
  const pictures = chunks.flatMap((text) => Array.from(text?.pictures.values() ?? []).flat());
  const rows = pictures.map((picture) => placePicture(picture, grid).rows + 1);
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
