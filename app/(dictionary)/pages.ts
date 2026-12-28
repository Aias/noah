import { BOOKMARKS, bookmarkNear, HEADWORD, isBookmark, readBookmarks } from './bookmarks';
import { CONTENTS, contentsPages } from './contents';
import { Edition } from './edition';
import {
  AUTHORS,
  chunkFor,
  filingKey,
  hrefOf,
  isInGallery,
  isSection,
  type ChunkSummary,
  type DictionaryChunk,
} from './format';
import { keyLine, SHOWS_KEY } from './key-line';
import {
  CAPTION_SIZE,
  FONT_SIZE,
  HEAD,
  INDENT,
  isBefore,
  isSamePlace,
  lastAtOrBefore,
  layOutPage,
  layOutWhole,
  meaningAt,
  pageGrid,
  startOfPageAround,
  startOfPageBefore,
  type Cursor,
  type Grid,
  type Layout,
  type Placed,
  type Spot,
} from './layout-page';
import { bandAround, noteHtml, plateHtml } from './plates';
import { pixelsPerRem, startsEntry, Typesetter } from './text';
import { TITLE_PAGE } from './title-page';
import { changeWord, fadeIn, fadeOut } from './transition';
import { getWordAtPoint, lookupWord } from './words';

/** Windows of text that are drawn above and below the one in view. */
const AROUND = 2;
/** Text at most this many windows from the known text is reached by laying out what is between. */
const LONGEST_WALK = 8;
/** Square rems that a character takes, on average over the whole dictionary. */
const AREA_PER_CHARACTER = 0.43;
/** Chrome misplaces text more than 2^24 device pixels down, and phones have up to 4 for each pixel. */
const TALLEST_TRACK = 4_000_000;
/** Windows of text to scroll through on each side where the track is too short for all of them. */
const ROOM = 100;
/** Where the title page stands, before the first word. The contents follow it, a word for each page. */
const TITLE: Cursor = { chunk: -1, word: 0, offset: 0, waiting: [] };
const FIRST: Cursor = { ...TITLE, chunk: 0 };
/** Rems that a list takes beside the pages of the gallery, of an author or of the bookmarks. */
const LIST_WIDTH = 15;
/** Milliseconds that the pointer stays on a word before its page is laid out. */
const REST = 50;

/** The headword or the meaning that is marked. */
interface Opened extends Cursor {
  /** The address that it was opened at, such as "bottom/1/8". The thesaurus marks only the headword. */
  id: string;
}

interface Page {
  edition: Edition;
  start: Cursor;
  /** Pixels from the start to the top of the view, in a text that scrolls smoothly. */
  offset?: number;
  /** The headword that starts the page after a resize. */
  place: Cursor;
  opened?: Opened;
}

/** A page, or a stretch of a text that scrolls smoothly, on the track. */
interface Drawn {
  element: HTMLElement;
  places: Layout['places'];
}

/** A word and the line that it stands on. */
interface Hovered {
  word: string;
  line: Element;
}

function lineOf(target: EventTarget | null): Element | undefined {
  const line = target instanceof Element && target.closest('.dictionary .columns > div > div > *');
  return line || undefined;
}

function spotOf(line: Element): Spot {
  const column = line.parentElement?.parentElement;
  const top = line.closest('.dictionary')?.getBoundingClientRect().top ?? 0;
  return {
    column: Array.from(column?.parentElement?.children ?? []).findIndex((item) => item === column),
    top: (line.getBoundingClientRect().top - top) / pixelsPerRem() - HEAD,
  };
}

/**
 * Shows the dictionary as pages the size of the window. The word in the address starts a page, and
 * the others are laid out from there in both directions as the reader scrolls. The track that they
 * stand on is about as tall as the whole dictionary. A text in a single column, and the gallery,
 * scroll smoothly instead, in stretches as tall as their text.
 */
export class Pages {
  private typesetter: Typesetter;
  private height = 0;
  private grid: Grid = {
    columns: 0,
    columnWidth: 0,
    columnHeight: 0,
    platesWidth: 0,
    isSmooth: false,
  };
  private dictionary: Edition;
  private thesaurus: Edition;
  /** The pages before the text, each with its height in pixels. */
  private front: Array<{ html: string; height: number }> = [];
  /** The book in view. */
  private edition: Edition;
  /** Where the known pages start and the last one ends, in the text and in pixels on the track. */
  private starts: Cursor[] = [];
  private tops: number[] = [];
  /** The known page that the others were laid out from. */
  private anchor = 0;
  /** Pixels of the track, and those above the text that scrolls smoothly to its end. */
  private total = 0;
  private smoothTop = 0;
  /** Whether the known pages were placed by a guess since the reader last stopped. */
  private guessed = false;
  private drawn = new Map<Cursor, Drawn>();
  /** Pages whose text is not known yet, by their tops. */
  private blanks = new Map<number, HTMLElement>();
  private track = document.createElement('div');
  /** An empty box for each page on the track, where scrolling can stop before the page is drawn. */
  private stops = document.createElement('div');
  /** What scrolls smoothly, with the line of words that stays over it. */
  private smooth = document.createElement('div');
  /** The pages that were in view, until the one that takes their place is drawn. */
  private leaving: HTMLElement[] = [];
  private hiding: Animation[] = [];
  /** When the page that was in view began to leave. */
  private left = 0;
  /** Lasts until the page in view has arrived. */
  private settling?: Promise<unknown>;
  /** The word that starts the page after a resize. */
  private place = TITLE;
  private opened?: Opened;
  /** The page in view for each entry of the browser's history. */
  private visited = new Map<string, Page>();
  private entry = '';
  private visits = 0;
  private opening: Promise<void>;
  /** The line that the reader clicked. */
  private clicked?: Element;
  /** The book to open the next word in, if the reader chose it in the search. */
  private searched?: Edition;
  private hovered?: Hovered;
  private resting = 0;
  /** The page for the word under the pointer. */
  private prepared?: { slug: string; line: Element; page: Promise<Page> };
  private scrolling = false;
  /** Where the pages last put the view, which the browser may not report as a scroll that ended. */
  private placed = 0;
  /** Where the reader was when the words over a smooth text last changed, unless they have to. */
  private namedAt?: number;
  private frame = 0;
  private stopped = new AbortController();
  private resizing: ResizeObserver;
  /** An element one rem wide, whose size changes with the reader's font size. */
  private rem = document.createElement('div');

  constructor(
    private scroller: HTMLElement,
    private contentsHtml: string,
    index: ReadonlyArray<DictionaryChunk>,
    /** Hears the id of the headword or section in view, or one from about there until its text is known. */
    private onMove: (
      id: string,
      isThesaurus: boolean,
      isBookmarks: boolean,
      author?: string
    ) => void
  ) {
    const { fontFamily } = getComputedStyle(scroller);
    this.typesetter = new Typesetter(
      fontFamily,
      FONT_SIZE,
      INDENT,
      new Typesetter(fontFamily, CAPTION_SIZE)
    );
    const { signal } = this.stopped;
    this.edition = this.dictionary = new Edition(index, this.typesetter, signal);
    this.thesaurus = new Edition(
      index.map((chunk) => ({ ...chunk, ...chunk.thesaurus })),
      this.typesetter,
      signal
    );
    this.track.className = 'relative';
    this.stops.className = 'stops';
    this.smooth.className = 'smooth';
    this.smooth.innerHTML = '<header><span></span><span></span><span></span></header>';
    this.track.append(this.stops, this.smooth);
    scroller.append(this.track);
    this.measure();
    scroller.addEventListener('scroll', () => this.scroll(true), { signal, passive: true });
    scroller.addEventListener('scrollend', () => this.scroll(false), { signal });
    scroller.addEventListener('pointermove', (event) => this.hover(event), { signal });
    addEventListener('click', ({ target }) => (this.clicked = lineOf(target)), { signal });
    addEventListener('storage', () => this.markBookmarks(), { signal });
    addEventListener('popstate', () => void (this.opening = this.open()), { signal });
    this.resizing = new ResizeObserver(() => {
      if (this.measure()) this.show();
    });
    this.rem.style.cssText = 'position:absolute;width:1rem';
    scroller.after(this.rem);
    this.opening = this.open();
    void this.opening.then(() => {
      this.resizing.observe(scroller);
      this.resizing.observe(this.rem);
    });
  }

  destroy(): void {
    this.stopped.abort();
    this.entry = '';
    this.resizing.disconnect();
    cancelAnimationFrame(this.frame);
    clearTimeout(this.resting);
    this.rem.remove();
    this.track.remove();
  }

  private get first(): Cursor {
    return this.edition.title ? FIRST : TITLE;
  }

  private get startsAtFirst(): boolean {
    const [{ chunk, word }] = this.starts;
    return chunk === this.first.chunk && !word;
  }

  private get endsAtLast(): boolean {
    return this.starts[this.starts.length - 1].chunk === this.edition.index.length;
  }

  /** The whole book that the next word opens in. */
  private get book(): Edition {
    const { edition } = this;
    return edition.whole ?? (edition === this.thesaurus ? this.thesaurus : this.dictionary);
  }

  private report(id: string): void {
    const { author, whole } = this.edition;
    this.onMove(id, this.book === this.thesaurus, Boolean(whole), author);
  }

  /** Whether a chunk scrolls smoothly instead of filling pages. */
  private isSmooth(chunk: number): boolean {
    return this.grid.isSmooth || chunk >= this.edition.gallery;
  }

  /** Whether a chunk has loaded. If not, it is loaded next and the pages are drawn again. */
  private has(chunk: number): boolean {
    const { edition } = this;
    if (edition.chunks[chunk] || chunk < 0 || chunk === edition.index.length) return true;
    if (!edition.isLoading) void edition.load(chunk).then(() => this.schedule());
    return false;
  }

  // ─── Pages ─────────────────────────────────────────────

  /** Pixels from the top of the track to the middle of the view. */
  private get middle(): number {
    return this.scroller.scrollTop + this.height / 2;
  }

  /** Pixels of the line of words over the text. */
  private get head(): number {
    return HEAD * pixelsPerRem();
  }

  /** Rems that a list takes beside the pages, which a phone shows over them. */
  private get listWidth(): number {
    return matchMedia('(width < 40rem)').matches ? 0 : LIST_WIDTH;
  }

  /** Rems from the edge of the window to the pages. */
  private get inset(): number {
    return this.edition.title ? this.listWidth : 0;
  }

  /** Divides the window into columns, and returns whether they changed. */
  private measure(): boolean {
    const { height, grid } = this;
    const rem = pixelsPerRem();
    this.height = this.scroller.clientHeight;
    this.track.style.setProperty('--page-height', `${this.height}px`);
    const width = this.scroller.clientWidth / rem - this.inset;
    this.grid = pageGrid(width, this.height / rem, this.listWidth);
    this.track.toggleAttribute('data-smooth', this.grid.isSmooth);
    const changed = height !== this.height || grid.columnWidth !== this.grid.columnWidth;
    if (changed) {
      this.prepared = undefined;
      const { isSmooth } = this.grid;
      const heading = isSmooth ? '' : this.headHtml(['Contents']);
      const pages = contentsPages(this.contentsHtml, this.track, isSmooth);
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

  /** Shows a page, or the current place at the start of one, and forgets the others. */
  private show(page?: Page): void {
    if (page) {
      ({ edition: this.edition, place: this.place, opened: this.opened } = page);
      this.measure();
    }
    const { start, offset = 0 } = page ?? this.startAt(this.place, this.edition);
    const lastBefore = this.front.length - 1;
    this.starts = [start.chunk < 0 ? { ...start, word: Math.min(start.word, lastBefore) } : start];
    const { scrollTop } = this.scroller;
    this.tops = [scrollTop - (this.isSmooth(start.chunk) ? offset : 0)];
    this.anchor = this.total = 0;
    this.namedAt = undefined;
    this.clear();
    this.number();
    const shift = this.scroller.scrollTop - scrollTop;
    for (const { style } of this.leaving) style.top = `${parseFloat(style.top) + shift}px`;
    this.draw();
  }

  private clear(): void {
    for (const { element } of this.drawn.values()) element.remove();
    for (const element of this.blanks.values()) element.remove();
    this.drawn.clear();
    this.blanks.clear();
  }

  /** The pages in view that are drawn. */
  private get inView(): Array<[Cursor, Drawn]> {
    const { scrollTop } = this.scroller;
    return this.starts.flatMap((start, i): Array<[Cursor, Drawn]> => {
      const drawn = this.drawn.get(start);
      const isInView =
        this.tops[i] < scrollTop + this.height - 1 && this.tops[i + 1] > scrollTop + 1;
      return drawn && isInView ? [[start, drawn]] : [];
    });
  }

  /** Starts to hide the page in view, and forgets it. */
  private leave(): void {
    const { inView } = this;
    if (!inView.length) return;
    for (const [start, { element }] of inView) {
      this.leaving.push(element);
      this.drawn.delete(start);
    }
    this.starts = [];
    this.clear();
    this.hiding = this.leaving.flatMap(fadeOut);
    this.left = performance.now();
  }

  /** Reveals the page that takes the place of the one that left. */
  private arrive(): void {
    const { leaving, hiding, left } = this;
    const pages = this.inView.map(([, { element }]) => element);
    if (!leaving.length || !pages.length) return;
    this.leaving = [];
    const animations = [...hiding, ...fadeIn(pages, leaving, performance.now() - left)];
    const settling = Promise.allSettled(animations.map(({ finished }) => finished));
    this.settling = settling;
    void settling.then(() => {
      for (const element of leaving) element.remove();
      if (this.settling !== settling) return;
      this.settling = undefined;
      this.schedule();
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
  private number(): void {
    const { starts, tops, height, edition } = this;
    const [first] = starts;
    const last = starts[starts.length - 1];
    const front = this.edition.title ? [] : this.front;
    const before =
      front
        .slice(0, first.chunk < 0 ? first.word : undefined)
        .reduce((sum, page) => sum + page.height, 0) +
      this.between(0, this.edition.characterAt(first));
    const shift = before - tops[0];
    const end = tops[tops.length - 1] + shift;
    const top = this.scroller.scrollTop + shift;
    const total = Math.max(
      end + this.between(this.edition.characterAt(last), this.edition.characters),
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
    else if (plates < 0)
      this.smoothTop = end + this.between(this.edition.characterAt(last), galleryAt);
    else if (plates > 0) this.smoothTop = this.tops[plates];
    else this.smoothTop = before - this.between(galleryAt, this.edition.characterAt(first));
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
    this.track.style.height = `${total + (hasSmooth ? this.head : 0)}px`;
    this.scroller.scrollTop = top;
    this.placed = this.scroller.scrollTop;
  }

  /** Puts a page on the track, below the line of words if that stays over it. */
  private put(element: HTMLElement, { chunk }: Cursor, top: number): void {
    element.style.top = `${top + (this.isSmooth(chunk) ? this.head : 0)}px`;
    if (!element.isConnected) this.track.append(element);
  }

  private section(html: string): HTMLElement {
    const { columns, columnWidth } = this.grid;
    const element = document.createElement('section');
    element.style.cssText = `left:${this.inset}rem;--columns:${columns};--column-width:${columnWidth}rem;--indent:${INDENT}rem`;
    element.innerHTML = html;
    return element;
  }

  /**
   * Lays out and draws a known page, the one before them for -1, or the one after them. Returns
   * whether its text has loaded.
   */
  private layOut(index: number): boolean {
    const { edition, grid, typesetter } = this;
    const { chunks } = edition;
    let start = this.starts[Math.max(0, index)];
    let end = index < this.anchor ? this.starts[index + 1] : undefined;
    if (index < 0) {
      const isFront = start.chunk < 0 || (!start.chunk && !start.word);
      const wordAfter = start.chunk < 0 ? start.word : this.front.length;
      end = start;
      start = isFront
        ? { ...TITLE, word: wordAfter - 1 }
        : startOfPageBefore(chunks, start, grid, typesetter);
    }
    if (!this.has(start.chunk)) return false;
    const number = Math.round(this.tops[Math.max(0, index)] / this.height) + Math.min(0, index);
    const { html, places, height, next } = this.pageFrom(number, start, end);
    if (!this.isSmooth(start.chunk) && !this.has(next.chunk)) return false;
    if (index < 0) {
      this.starts.unshift(start);
      this.tops.unshift(this.tops[0] - height);
      this.anchor++;
    } else if (index === this.starts.length - 1) {
      this.starts.push(next);
      this.tops.push(this.tops[index] + height);
    }
    if (this.isSmooth(start.chunk) !== this.isSmooth(next.chunk)) this.number();
    const top = this.tops[Math.max(0, index)];
    const element = this.section(html);
    element.style.height = `${height}px`;
    this.put(element, start, top);
    this.blanks.get(top)?.remove();
    this.blanks.delete(top);
    this.drawn.set(start, { element, places });
    this.markBookmarks();
    if (this.opened) {
      const place = `"${this.opened.chunk}-${this.opened.word}"`;
      const at = `[data-start=${place}]`;
      const meaning = `[data-paragraph=${place}] > :nth-child(1 of .font-bold, .italic)`;
      element
        .querySelector(`${at}${HEADWORD}, .plates a${at}, ${meaning}`)
        ?.setAttribute('aria-current', 'location');
    }
    return true;
  }

  /** The page that starts at a place, or the stretch of a smooth text, with its height in pixels. */
  private pageFrom(number: number, start: Cursor, end?: Cursor): Layout {
    const { edition, grid, typesetter } = this;
    const { chunks, index, title } = edition;
    if (start.chunk < 0) {
      const word = start.word + 1;
      const next = word < this.front.length ? { ...TITLE, word } : FIRST;
      return { ...this.front[start.word], places: [], next };
    }
    const page = layOutPage(chunks, start, grid, typesetter, end);
    const { next } = page;
    const room = this.height - this.head;
    const isWhole = title && !start.chunk && !start.word && next.chunk === index.length;
    if (this.isSmooth(start.chunk)) {
      const height = Math.round(page.height * pixelsPerRem());
      if (!isWhole || height > room) return { ...page, height };
      return { ...page, html: layOutWhole(chunks, grid, typesetter), height: room };
    }
    const foot = SHOWS_KEY ? keyLine(number, this.scroller.clientWidth / pixelsPerRem()) : '';
    const [first, last] = [this.edition.titleAt(start), this.edition.titleAt(next, -1)];
    const isWide = page.places.some(({ column }) => column);
    let words: Iterable<string> = new Set([first, last]);
    if (title) words = isWide && !isWhole ? [first, title, last] : [title];
    const html = isWhole ? layOutWhole(chunks, grid, typesetter) : page.html;
    return { ...page, html: this.headHtml(words) + html + foot, height: this.height };
  }

  private headHtml(words: Iterable<string>): string {
    const spans = Array.from(
      words,
      (word) =>
        `<span>${word && `<button type="button" aria-haspopup="dialog">${word}</button>`}</span>`
    );
    return `<header>${spans.join('')}</header>`;
  }

  /** What stands at a height of a text that scrolls smoothly. */
  private placeAt(top: number): Cursor {
    const index = Math.max(0, lastAtOrBefore(this.tops.slice(0, -1), top));
    const start = this.starts[index];
    const places = this.drawn.get(start)?.places;
    const place = places?.findLast((at) => this.tops[index] + at.top * pixelsPerRem() <= top);
    return place ? { ...place, waiting: [] } : start;
  }

  /**
   * Names the first and the last word in view over a text that scrolls smoothly. They change once
   * for each window that the reader scrolls, as if they turned a page, and when a view that was
   * still loading is complete.
   */
  private nameSmooth(isComplete: boolean): void {
    if (this.smooth.hidden) return;
    const { edition, namedAt, inView } = this;
    const { scrollTop } = this.scroller;
    const rem = pixelsPerRem();
    const room = this.height - this.head;
    const top = this.placeAt(scrollTop + rem / 2);
    const isGallery = top.chunk >= edition.gallery;
    if (!isGallery && namedAt !== undefined && Math.abs(scrollTop - namedAt) < room) return;
    let [first, last] = [top, this.placeAt(scrollTop + room - rem)].map((place) =>
      edition.titleAt(place)
    );
    if (!inView.length) first = last = this.chunkNear(this.middle)?.headword ?? '';
    const gallery = edition.index[edition.gallery]?.headword;
    const title = isGallery ? gallery : (edition.title ?? '');
    if (last === first || last === gallery) last = '';
    if (first === title || edition.title) first = '';
    if (edition.title) last = '';
    const [header] = this.smooth.children;
    header.toggleAttribute('data-gallery', isGallery);
    for (const [i, word] of [first, title, last].entries())
      changeWord(header.children[i], word, scrollTop >= (namedAt ?? 0));
    this.namedAt = isComplete ? scrollTop : undefined;
  }

  /** The character that would stand at a height of the track if what isn't known were filled evenly. */
  private guess(top: number): number {
    const { starts, tops, edition } = this;
    const marks = [
      { top: 0, character: 0 },
      { top: tops[0], character: this.edition.characterAt(starts[0]) },
      {
        top: tops[tops.length - 1],
        character: this.edition.characterAt(starts[starts.length - 1]),
      },
      { top: this.total, character: this.edition.characters },
    ];
    if (!this.grid.isSmooth)
      marks.push({
        top: this.smoothTop,
        character: edition.charactersBefore[edition.gallery],
      });
    marks.sort((a, b) => a.top - b.top);
    const after = marks.findIndex((mark) => mark.top > top);
    if (after < 1) return after ? this.edition.characters : 0;
    const [low, high] = marks.slice(after - 1);
    const share = (top - low.top) / (high.top - low.top);
    return low.character + share * (high.character - low.character);
  }

  /** Whether the reader has gone too far from the known pages to lay out those between. */
  private isFar(): boolean {
    const { middle, tops, total } = this;
    const walk = LONGEST_WALK * this.height;
    return (
      middle > tops[tops.length - 1] + walk ||
      middle < tops[0] - walk ||
      (this.guessed &&
        ((middle < walk && !this.startsAtFirst) || (middle >= total - walk && !this.endsAtLast)))
    );
  }

  /**
   * Starts a page far from the known ones with an entry about as far into the dictionary. Near the
   * first page or the last, the pages are counted from there.
   */
  private land(): boolean {
    const { middle, height } = this;
    const { index, chunks, charactersBefore, gallery } = this.edition;
    const walk = LONGEST_WALK * height;
    const isLast = middle >= this.total - walk;
    if (isLast || middle < walk) {
      this.starts = [isLast ? { ...FIRST, chunk: index.length } : this.first];
      this.tops = [isLast ? this.total : 0];
      this.anchor = 0;
      this.clear();
      return true;
    }
    const character = this.guess(middle);
    const chunk = Math.min(lastAtOrBefore(charactersBefore, character), index.length - 1);
    if (!this.has(chunk)) return false;
    const text = chunks[chunk];
    if (!text) return false;
    const share = (character - charactersBefore[chunk]) / index[chunk].characters;
    const entry = chunk < gallery ? lastAtOrBefore(text.entries, share * text.words.length) : 0;
    this.starts = [{ chunk, word: text.entries[entry], offset: 0, waiting: [] }];
    this.tops = [
      this.isSmooth(chunk) ? this.scroller.scrollTop : Math.floor(middle / height) * height,
    ];
    this.anchor = 0;
    this.guessed = true;
    this.clear();
    return true;
  }

  private scroll(scrolling: boolean): void {
    this.scrolling = scrolling && this.scroller.scrollTop !== this.placed;
    this.schedule();
  }

  private schedule(): void {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  /** The page nearest to the middle of the view that is not drawn, and pixels from there to it. */
  private nearest(): { index: number; distance: number } | undefined {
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
  private tidy(): void {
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
      const element = this.section(this.headHtml([word]));
      element.style.top = `${top}px`;
      this.track.append(element);
      this.blanks.set(top, element);
    }
  }

  /** Lays out what is in view, or else the page that the reader needs next, one for each frame. */
  private draw(): void {
    if (!this.starts.length) return;
    let next = this.nearest();
    const isInView = () => next && next.distance < this.height / 2 - 1;
    if (!this.scrolling && !isInView()) this.updateAddress();
    else this.report(this.chunkNear(this.middle)?.first ?? '');
    const isLost = this.isFar() && !this.land();
    this.tidy();
    if (isLost) {
      this.nameSmooth(false);
      return;
    }
    next = this.nearest();
    let isDrawn = false;
    while (next && (isInView() || (!isDrawn && !this.settling)) && this.layOut(next.index)) {
      isDrawn = true;
      next = this.nearest();
    }
    this.arrive();
    this.nameSmooth(!isInView());
    if (isDrawn) this.schedule();
    else if (!next) {
      const [{ chunk }] = this.starts;
      const { chunk: last } = this.starts[this.starts.length - 1];
      if (this.has(Math.max(0, chunk - 1))) this.has(Math.min(this.edition.index.length, last + 1));
    }
  }

  /** The chunk that stands at a height of the track, or about there. */
  private chunkNear(top: number): ChunkSummary | undefined {
    const { index, charactersBefore } = this.edition;
    const character = this.guess(top);
    const chunk = Math.min(lastAtOrBefore(charactersBefore, character), index.length - 1);
    return character ? index[chunk] : undefined;
  }

  private markBookmarks(): void {
    const ids = new Set(readBookmarks().split(' '));
    for (const button of this.track.querySelectorAll<HTMLButtonElement>('.bookmark'))
      button.setAttribute('aria-pressed', `${ids.has(button.value)}`);
  }

  // ─── The address ───────────────────────────────────────

  /** Puts the opened word in the address, or the first word in view if it isn't there. */
  private updateAddress(): void {
    this.guessed = false;
    this.number();
    const { edition, openedInView, starts, tops } = this;
    const { scrollTop } = this.scroller;
    const index = Math.max(0, lastAtOrBefore(tops.slice(0, -1), scrollTop + 1));
    const places = this.placesInView();
    const headwords = places.filter((place) => {
      const text = edition.chunks[place.chunk];
      return text && startsEntry(text, place);
    });
    const first = this.isSmooth(starts[index].chunk) ? this.placeAt(scrollTop) : starts[index];
    const place = openedInView
      ? (headwords.findLast((headword) => !isBefore(openedInView, headword)) ?? openedInView)
      : (headwords[0] ?? first);
    this.place = { ...place, waiting: [] };
    const id = this.edition.headwordAt(this.place);
    let address = id;
    if (edition.author) address = AUTHORS + edition.author;
    else if (edition.whole) address = BOOKMARKS + id;
    if (decodeURIComponent(location.hash.slice(1)) !== address)
      history.replaceState(history.state, '', address ? hrefOf(address) : '/');
    this.visited.set(this.entry, {
      edition,
      start: starts[index],
      offset: scrollTop - tops[index],
      place: this.place,
      opened: this.opened,
    });
    this.report(id);
  }

  /** The headword or the meaning that is marked, if the reader sees it. */
  private get openedInView(): Placed | undefined {
    const { opened } = this;
    return opened && this.placesInView().find((place) => isSamePlace(place, opened));
  }

  /** The paragraphs and pictures whose tops are in view. */
  private placesInView(): Placed[] {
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

  /** Lays out the page for the word under the pointer, so that a click can show it at once. */
  private hover({ target, clientX, clientY, pointerType }: PointerEvent): void {
    const line = lineOf(target);
    const hash =
      target instanceof Element
        ? target.closest<HTMLAnchorElement>('a[href^="#"]')?.hash
        : undefined;
    const word = hash ?? getWordAtPoint(clientX, clientY)?.word;
    if (word === this.hovered?.word && line === this.hovered?.line) return;
    const hovered = word && line && pointerType !== 'touch' ? { word, line } : undefined;
    this.hovered = hovered;
    clearTimeout(this.resting);
    if (hovered) this.resting = window.setTimeout(() => void this.prepare(hovered), REST);
  }

  private async prepare(hovered: Hovered): Promise<void> {
    const { word, line } = hovered;
    const slug = word.startsWith('#') ? decodeURIComponent(word.slice(1)) : await lookupWord(word);
    if (!slug || this.hovered !== hovered || this.scrolling || !this.starts.length) return;
    if (this.prepared?.slug === slug && this.prepared.line === line) return;
    const page = this.find(this.among(slug), this.book, line);
    this.prepared = { slug, line, page };
    await page.catch(() => (this.prepared = undefined));
  }

  /** The address of a word, which stays among the bookmarks in view if it is one of them. */
  private among(slug: string): string {
    return this.edition.whole && isBookmark(slug) ? BOOKMARKS + slug : slug;
  }

  /** Where to start a page to show a place. A picture stands in the middle of the window. */
  private startAt(place: Cursor, { chunks }: Edition): Pick<Page, 'start' | 'offset'> {
    const text = chunks[place.chunk];
    if (!text || !isInGallery(text.slugs[0])) return { start: place };
    const { band, above } = bandAround(text, place, this.grid, this.typesetter);
    return { start: { ...place, word: 0, offset: band }, offset: above * pixelsPerRem() };
  }

  /** Loads the page for a headword, which stands near a line of the page in view if one is given. */
  private async find(id: string, edition: Edition, line?: Element): Promise<Page> {
    if (!id || id === CONTENTS) {
      const start = { ...TITLE, word: id ? 1 : 0 };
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
      return this.find(word, isBookmark(word) ? await edition.bookmarks() : edition, line);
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
      ? { ...FIRST, chunk: chunk + 1 }
      : { chunk, word: first < next ? first : text.entries[found], offset: 0, waiting: [] };
    const marked = meaning ? meaningAt(text, meaning, first, next) : undefined;
    const opened = { ...place, word: marked ?? place.word, id };
    if (isInGallery(id)) return { edition, place, opened, ...this.startAt(place, edition) };
    const { grid, typesetter } = this;
    const pages = { ...grid, isSmooth: false };
    for (;;) {
      const start =
        spot && !grid.isSmooth ? startOfPageAround(chunks, place, spot, grid, typesetter) : place;
      const { places, next } = layOutPage(chunks, start, pages, typesetter);
      if (!chunks[next.chunk] && next.chunk < index.length) await edition.load(next.chunk);
      else if (place === opened || isBefore(opened, next)) {
        const { top = 0 } = places.find((other) => isSamePlace(other, opened)) ?? {};
        const above = spot ? Math.min(spot.top, grid.columnHeight - top - 1) : 0;
        const offset = -Math.max(0, above) * pixelsPerRem();
        return { edition, start, offset, place, opened };
      } else place = opened;
    }
  }

  /**
   * Shows the word in the address, or the same page as before after Back and Forward. A finger that
   * slides over the letters replaces the address faster than some pages load, so each page has to
   * appear first, and the letters passed in the meantime are left out.
   */
  private async open(): Promise<void> {
    const visit = ++this.visits;
    const entry = navigation.currentEntry?.key ?? '';
    const isReplaced = entry === this.entry;
    if (isReplaced) await this.opening;
    if (visit !== this.visits) return;
    const visited = isReplaced ? undefined : this.visited.get(entry);
    this.entry = entry;
    const { clicked, prepared } = this;
    const book = this.searched ?? this.book;
    const slug = decodeURIComponent(location.hash.slice(1));
    const id = this.among(slug);
    this.clicked = this.prepared = this.searched = undefined;
    this.leave();
    if (visited) {
      this.show(visited);
      return;
    }
    const isPrepared = prepared?.slug === slug && prepared.line === clicked;
    if (!isPrepared) await Promise.all(this.hiding.map(({ ready }) => ready));
    const page = await (isPrepared ? prepared.page : this.find(id, book, clicked)).catch(
      () => undefined
    );
    if (entry === this.entry) this.show(page);
  }

  /** Shows the word in view again in another book. */
  private reopen(book: Edition, isAmongBookmarks: boolean): void {
    this.opening = this.opening.then(async () => {
      const { entry, edition, opened } = this;
      const headword = edition.headwordAt(this.place);
      const id = opened && edition.headwordAt(opened) === headword ? opened.id : headword;
      this.leave();
      const address = isAmongBookmarks ? BOOKMARKS + id : id;
      const page = await this.find(address, book).catch(() => undefined);
      if (entry === this.entry) this.show(page);
    });
  }

  /** Shows the thesaurus or the dictionary, open at the same word. */
  showThesaurus(isShown: boolean): void {
    if (this.edition.author) {
      // Back returns to the author.
      this.searchThesaurus();
      location.assign(hrefOf(this.edition.headwordAt(this.place)));
    } else this.reopen(isShown ? this.thesaurus : this.dictionary, Boolean(this.edition.whole));
  }

  /** Shows only the bookmarks, open near the marked word or else at the first, or the whole book. */
  showBookmarks(isShown: boolean): void {
    const { openedInView, edition } = this;
    const id = openedInView ? edition.headwordAt(openedInView) : '';
    if (isShown) location.assign(hrefOf(BOOKMARKS + bookmarkNear(id)));
    else this.reopen(this.book, false);
  }

  /** What stands beside a picture of the gallery, or beside a link to one. */
  async readPlate({ dataset, hash }: HTMLAnchorElement): Promise<string> {
    const { edition, typesetter } = this;
    const { start } = dataset;
    if (start) {
      const [chunk, word] = start.split('-').map(Number);
      const text = edition.chunks[chunk];
      return text ? noteHtml(typesetter, text, word) : '';
    }
    const book = this.book;
    const slug = decodeURIComponent(hash.slice(1));
    const chunk = chunkFor(slug, book.index);
    await book.load(chunk);
    const text = book.chunks[chunk];
    return text ? plateHtml(typesetter, text, slug) : '';
  }

  /** Makes the next word open in the thesaurus. */
  searchThesaurus(): void {
    this.searched = this.thesaurus;
  }
}
