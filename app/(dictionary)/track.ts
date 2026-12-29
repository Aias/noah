import { isPhone } from '~/lib/platform';
import { contentsPages } from './contents';
import type { Edition } from './edition';
import type { ChunkSummary } from './format';
import { HEAD, pageGrid, type Grid } from './page-grid';
import {
  cursorAt,
  FIRST,
  isEnd,
  lastAtOrBefore,
  TITLE,
  type Cursor,
  type Layout,
  type Placed,
} from './place';
import { TITLE_PAGE } from './title-page';
import { INDENT, pixelsPerRem, type Typesetter } from './typesetter';

/** Windows of text that are drawn above and below the one in view. */
const AROUND = 2;
/** Square rems that a character takes, on average over the whole dictionary. */
const AREA_PER_CHARACTER = 0.43;
/** Chrome misplaces text more than 2^24 device pixels down, and phones have up to 4 for each pixel. */
const TALLEST_TRACK = 4_000_000;
/** Windows of text to scroll through on each side where the track is too short for all of them. */
const ROOM = 100;
/** Rems that a list takes beside the pages of the gallery, of an author or of the bookmarks. */
const LIST_WIDTH = 15;

/** A page, or a stretch of a text that scrolls smoothly, on the track. */
interface Drawn {
  element: HTMLElement;
  places: Layout['places'];
}

/** The words over a page, each of which opens the search. */
export function headHtml(words: Iterable<string>): string {
  const spans = Array.from(
    words,
    (word) =>
      `<span>${word && `<button type="button" aria-haspopup="dialog">${word}</button>`}</span>`
  );
  return `<header>${spans.join('')}</header>`;
}

/**
 * Where the known pages stand on a track about as tall as the whole text, so that the reader can
 * scroll to any part of it before the pages there are known.
 */
export class Track {
  readonly element = document.createElement('div');
  /** An empty box for each page on the track, where scrolling can stop before the page is drawn. */
  private stops = document.createElement('div');
  /** What scrolls smoothly, with the line of words that stays over it. */
  readonly smooth = document.createElement('div');
  /** The pages before the text, each with its height in pixels. */
  front: Array<{ html: string; height: number }> = [];
  height = 0;
  grid: Grid;
  /** Where the known pages start and the last one ends, in the text and in pixels on the track. */
  starts: Cursor[] = [];
  tops: number[] = [];
  /** The known page that the others were laid out from. */
  anchor = 0;
  /** Pixels of the track, and those above the text that scrolls smoothly to its end. */
  total = 0;
  private smoothTop = 0;
  readonly drawn = new Map<Cursor, Drawn>();
  /** Pages whose text is not known yet, by their tops. */
  readonly blanks = new Map<number, HTMLElement>();
  /** Where the pages last put the view, which the browser may not report as a scroll that ended. */
  placed = 0;
  /** Where the reader was when the words over a smooth text last changed, unless they have to. */
  namedAt?: number;

  constructor(
    readonly scroller: HTMLElement,
    /** The book in view. */
    public edition: Edition,
    private typesetter: Typesetter,
    private contentsHtml: string
  ) {
    this.grid = pageGrid(0, 0, typesetter);
    this.element.className = 'relative';
    this.stops.className = 'stops';
    this.smooth.className = 'smooth';
    this.smooth.innerHTML = '<header><span></span><span></span><span></span></header>';
    this.element.append(this.stops, this.smooth);
    scroller.append(this.element);
    this.measure();
  }

  get first(): Cursor {
    return this.edition.title ? FIRST : TITLE;
  }

  get startsAtFirst(): boolean {
    const [{ chunk, word }] = this.starts;
    return chunk === this.first.chunk && !word;
  }

  get endsAtLast(): boolean {
    return isEnd(this.starts[this.starts.length - 1], this.edition.index);
  }

  /** Whether a chunk scrolls smoothly instead of filling pages. */
  isSmooth(chunk: number): boolean {
    return this.grid.isSmooth || chunk >= this.edition.gallery;
  }

  /** Pixels from the top of the track to the middle of the view. */
  get middle(): number {
    return this.scroller.scrollTop + this.height / 2;
  }

  /** Pixels of the line of words over the text. */
  get head(): number {
    return HEAD * pixelsPerRem();
  }

  /** Rems that a list takes beside the pages, which a phone shows over them. */
  private get listWidth(): number {
    return isPhone() ? 0 : LIST_WIDTH;
  }

  /** Rems from the edge of the window to the pages. */
  private get inset(): number {
    return this.edition.title ? this.listWidth : 0;
  }

  /** Divides the window into columns, and returns whether they changed. */
  measure(): boolean {
    const { height, grid } = this;
    const rem = pixelsPerRem();
    this.height = this.scroller.clientHeight;
    this.element.style.setProperty('--page-height', `${this.height}px`);
    const width = this.scroller.clientWidth / rem - this.inset;
    this.grid = pageGrid(width, this.height / rem, this.typesetter, this.listWidth);
    this.element.toggleAttribute('data-smooth', this.grid.isSmooth);
    const changed = height !== this.height || grid.columnWidth !== this.grid.columnWidth;
    if (changed) {
      const { isSmooth } = this.grid;
      const heading = isSmooth ? '' : headHtml(['Contents']);
      const pages = contentsPages(this.contentsHtml, this.element, isSmooth);
      this.front = [
        { html: TITLE_PAGE, height: this.height - (isSmooth ? this.head : 0) },
        ...pages.map(({ html, height }) => ({
          html: heading + html,
          height: isSmooth ? height : this.height,
        })),
      ];
    }
    return changed;
  }

  /** Forgets the known pages, and starts again from a place at a height of the track. */
  startFrom(start: Cursor, top: number): void {
    this.starts = [start];
    this.tops = [top];
    this.anchor = 0;
    this.clear();
  }

  clear(): void {
    for (const { element } of this.drawn.values()) element.remove();
    for (const element of this.blanks.values()) element.remove();
    this.drawn.clear();
    this.blanks.clear();
  }

  /** The pages in view that are drawn. */
  get inView(): Array<[Cursor, Drawn]> {
    const { scrollTop } = this.scroller;
    return this.starts.flatMap((start, i): Array<[Cursor, Drawn]> => {
      const drawn = this.drawn.get(start);
      const isInView =
        this.tops[i] < scrollTop + this.height - 1 && this.tops[i + 1] > scrollTop + 1;
      return drawn && isInView ? [[start, drawn]] : [];
    });
  }

  /** How many windows some characters fill, or fewer if the track would be too tall. */
  private windowsFor(characters: number): number {
    const { columns, columnWidth, columnHeight } = this.grid;
    const share = characters / this.edition.characters;
    return Math.min(
      (characters * AREA_PER_CHARACTER) / (columns * columnWidth * columnHeight),
      share * (TALLEST_TRACK / this.height + ROOM)
    );
  }

  /** Pixels that the text between two characters takes, in whole pages before the gallery. */
  private between(from: number, to: number): number {
    const gallery = this.edition.charactersBefore[this.edition.gallery];
    const windows = this.windowsFor(Math.min(to, gallery) - Math.min(from, gallery));
    const plates = this.windowsFor(Math.max(to, gallery) - Math.max(from, gallery));
    return this.height * ((this.grid.isSmooth ? windows : Math.ceil(windows)) + plates);
  }

  /**
   * Places the known pages by the text before them, and makes the track long enough for the text
   * after them, if either differs by a tenth from the track there now, or if the gallery doesn't
   * start where the last page ends. The view doesn't change.
   */
  number(): void {
    const { starts, tops, height, edition } = this;
    const [first] = starts;
    const last = starts[starts.length - 1];
    const front = edition.title ? [] : this.front;
    const before =
      front
        .slice(0, first.chunk < 0 ? first.word : undefined)
        .reduce((sum, page) => sum + page.height, 0) + this.between(0, edition.characterAt(first));
    const shift = before - tops[0];
    const end = tops[tops.length - 1] + shift;
    const top = this.scroller.scrollTop + shift;
    const total = Math.max(
      end + this.between(edition.characterAt(last), edition.characters),
      this.endsAtLast ? 0 : top + 2 * height
    );
    const plates = starts.findIndex(({ chunk }) => chunk >= edition.gallery);
    const isParted = !this.grid.isSmooth && plates > 0 && tops[plates] !== this.smoothTop;
    if (
      !isParted &&
      Math.abs(shift) * 10 <= top &&
      Math.abs(total - this.total - shift) * 10 <= total - height - top
    )
      return;
    this.total = total;
    this.tops = tops.map((each) => each + shift);
    if (this.namedAt !== undefined) this.namedAt += shift;
    const galleryAt = edition.charactersBefore[edition.gallery];
    if (this.grid.isSmooth) this.smoothTop = 0;
    else if (plates < 0) this.smoothTop = end + this.between(edition.characterAt(last), galleryAt);
    else if (plates > 0) this.smoothTop = this.tops[plates];
    else this.smoothTop = before - this.between(galleryAt, edition.characterAt(first));
    for (const [i, start] of starts.entries()) {
      const element = this.drawn.get(start)?.element;
      if (element) this.put(element, start, this.tops[i]);
    }
    for (const element of this.blanks.values()) element.remove();
    this.blanks.clear();
    const hasSmooth = this.smoothTop < total;
    const { children } = this.stops;
    const pages = Math.round(this.smoothTop / height);
    while (children.length > pages) children[pages].remove();
    this.stops.insertAdjacentHTML('beforeend', '<div></div>'.repeat(pages - children.length));
    this.smooth.hidden = !hasSmooth;
    this.smooth.style.top = `${this.smoothTop}px`;
    this.element.style.height = `${total + (hasSmooth ? this.head : 0)}px`;
    this.scroller.scrollTop = top;
    this.placed = this.scroller.scrollTop;
  }

  /** Puts a page on the track, below the line of words if that stays over it. */
  private put(element: HTMLElement, { chunk }: Cursor, top: number): void {
    element.style.top = `${top + (this.isSmooth(chunk) ? this.head : 0)}px`;
    if (!element.isConnected) this.element.append(element);
  }

  /** Puts a known page on the track, or the one before them for -1, or the one after them. */
  add(index: number, start: Cursor, { html, places, height, next }: Layout): HTMLElement {
    const { starts, tops, blanks } = this;
    if (index < 0) {
      starts.unshift(start);
      tops.unshift(tops[0] - height);
      this.anchor++;
    } else if (index === starts.length - 1) {
      starts.push(next);
      tops.push(tops[index] + height);
    }
    if (this.isSmooth(start.chunk) !== this.isSmooth(next.chunk)) this.number();
    const top = this.tops[Math.max(0, index)];
    const element = this.section(html);
    element.style.height = `${height}px`;
    this.put(element, start, top);
    blanks.get(top)?.remove();
    blanks.delete(top);
    this.drawn.set(start, { element, places });
    return element;
  }

  private section(html: string): HTMLElement {
    const { columns, columnWidth } = this.grid;
    const element = document.createElement('section');
    element.style.cssText = `left:${this.inset}rem;--columns:${columns};--column-width:${columnWidth}rem;--indent:${INDENT}rem`;
    element.innerHTML = html;
    return element;
  }

  /** What stands at a height of a text that scrolls smoothly. */
  placeAt(top: number): Cursor {
    const index = Math.max(0, lastAtOrBefore(this.tops.slice(0, -1), top));
    const start = this.starts[index];
    const places = this.drawn.get(start)?.places;
    const place = places?.findLast((at) => this.tops[index] + at.top * pixelsPerRem() <= top);
    return place ? cursorAt(place.chunk, place.word, place.offset) : start;
  }

  /** The character that would stand at a height of the track if what isn't known were filled evenly. */
  guess(top: number): number {
    const { starts, tops, edition } = this;
    const marks = [
      { top: 0, character: 0 },
      { top: tops[0], character: edition.characterAt(starts[0]) },
      {
        top: tops[tops.length - 1],
        character: edition.characterAt(starts[starts.length - 1]),
      },
      { top: this.total, character: edition.characters },
    ];
    if (!this.grid.isSmooth)
      marks.push({ top: this.smoothTop, character: edition.charactersBefore[edition.gallery] });
    marks.sort((a, b) => a.top - b.top);
    const after = marks.findIndex((mark) => mark.top > top);
    if (after < 1) return after ? edition.characters : 0;
    const [low, high] = marks.slice(after - 1);
    const share = (top - low.top) / (high.top - low.top);
    return low.character + share * (high.character - low.character);
  }

  /** The page nearest to the middle of the view that is not drawn, and pixels from there to it. */
  nearest(): { index: number; distance: number } | undefined {
    const { starts, tops, middle } = this;
    const last = starts.length - 1;
    const missing = starts.slice(0, last).flatMap((start, index) => {
      const distance = Math.max(tops[index] - middle, middle - tops[index + 1]);
      return this.drawn.has(start) ? [] : [{ index, distance }];
    });
    if (!this.endsAtLast) missing.push({ index: last, distance: tops[last] - middle });
    if (!this.startsAtFirst && tops[0] > 0) missing.push({ index: -1, distance: middle - tops[0] });
    return missing
      .filter(({ distance }) => distance < (AROUND + 0.5) * this.height)
      .sort((a, b) => a.distance - b.distance)[0];
  }

  /** Removes the pages far from the view, and puts empty ones where the text is not known yet. */
  tidy(): void {
    const { middle, height, starts, tops } = this;
    const far = (AROUND + 1.5) * height;
    for (const [start, { element }] of this.drawn) {
      const index = starts.indexOf(start);
      if (tops[index] < middle + far && tops[index + 1] > middle - far) continue;
      element.remove();
      this.drawn.delete(start);
    }
    const blank = new Set(
      Array.from(
        { length: 2 * AROUND + 1 },
        (_, step) => (Math.floor(middle / height) + step - AROUND) * height
      ).filter((top) => {
        const index = tops.indexOf(top);
        return top >= 0 && top < this.smoothTop && !(index >= 0 && this.drawn.has(starts[index]));
      })
    );
    for (const [top, element] of this.blanks)
      if (!blank.has(top)) {
        element.remove();
        this.blanks.delete(top);
      }
    for (const top of blank) {
      if (this.blanks.has(top)) continue;
      const word = this.chunkNear(top + height / 2)?.headword ?? '';
      const element = this.section(headHtml([word]));
      element.style.top = `${top}px`;
      this.element.append(element);
      this.blanks.set(top, element);
    }
  }

  /** The chunk that stands at a height of the track, or about there. */
  chunkNear(top: number): ChunkSummary | undefined {
    const { index, charactersBefore } = this.edition;
    const character = this.guess(top);
    const chunk = Math.min(lastAtOrBefore(charactersBefore, character), index.length - 1);
    return character ? index[chunk] : undefined;
  }

  /** The paragraphs and pictures whose tops are in view. */
  placesInView(): Placed[] {
    const { scrollTop } = this.scroller;
    const rem = pixelsPerRem();
    return this.inView.flatMap(([start, { places }]) => {
      const above = scrollTop - this.tops[this.starts.indexOf(start)];
      return places.filter(({ top }) => {
        const below = top * rem - above;
        return below > -rem / 2 && below < this.height - this.head;
      });
    });
  }
}
