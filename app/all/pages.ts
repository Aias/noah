import { filingKey, type ChunkSummary } from './format';
import {
  CAPTION_SIZE,
  FONT_SIZE,
  INDENT,
  layOutPage,
  pageGrid,
  startOfPageAround,
  startOfPageBefore,
  type Cursor,
  type Grid,
  type Spot,
} from './layout-page';
import { pixelsPerRem, Typesetter, type Chunk } from './text';

/** The page in view and those drawn beside it, in the order in which they are laid out. */
const DRAWN = [0, 1, -1, 2, -2];
/** A page at most this far from the known ones is reached by laying out those between. */
const LONGEST_WALK = 8;
/** Square rems that a character takes, on average over the whole dictionary. */
const AREA_PER_CHARACTER = 0.4;
/** Chrome misplaces text more than 2^24 device pixels down, and phones have up to 4 for each pixel. */
const TALLEST_TRACK = 4_000_000;
/** Milliseconds in which the page in view fades into the one that a click opens. */
const FADE = 120;
/** Pages to scroll through on each side where the track is too short for all of them. */
const ROOM = 100;

function lastAtOrBefore(sorted: ReadonlyArray<number>, value: number): number {
  const after = sorted.findIndex((item) => item > value);
  return (after < 0 ? sorted.length : after) - 1;
}

/**
 * Shows the dictionary as pages the size of the window. The word in the address starts a page, and
 * the others are laid out from there in both directions as the reader scrolls. The track that they
 * stand on is about as tall as the whole dictionary.
 */
export class Pages {
  private typesetter: Typesetter;
  private height = 0;
  private grid: Grid = { columns: 0, columnWidth: 0, columnHeight: 0 };
  private chunks: Array<Chunk | undefined> = [];
  private loading = new Map<number, Promise<void>>();
  /** Characters before each chunk, and in the whole dictionary. */
  private charactersBefore = [0];
  /** Where each known page starts and the last one ends, from page number `lowest` on. */
  private starts: Cursor[] = [];
  private lowest = 0;
  /** The page that the others were laid out from. */
  private anchor = 0;
  /** Pages on the track. */
  private total = 0;
  /** Whether the known pages were placed by a guess since the reader last stopped. */
  private guessed = false;
  private drawn = new Map<number, { element: HTMLElement; complete: boolean }>();
  private track = document.createElement('div');
  /** An empty box for each page on the track, where scrolling can stop before the page is drawn. */
  private stops = document.createElement('div');
  /** The page that was in view, shown over the others until the one that replaces it is drawn. */
  private cover?: HTMLElement;
  /** The word that starts the page after a resize. */
  private place: Cursor = { chunk: 0, word: 0, offset: 0, waiting: [] };
  /** The entry whose headword is marked. */
  private opened?: Cursor;
  /** Where the page in view started, and its words, for each entry of the browser's history. */
  private visited = new Map<string, { start: Cursor; place: Cursor; opened?: Cursor }>();
  private entry = '';
  private visits = 0;
  /** The line that the reader clicked. */
  private clicked?: Spot;
  private scrolling = false;
  private frame = 0;
  private stopped = new AbortController();
  private resizing: ResizeObserver;
  /** An element one rem wide, whose size changes with the reader's font size. */
  private rem = document.createElement('div');

  constructor(
    private scroller: HTMLElement,
    private index: ReadonlyArray<ChunkSummary>
  ) {
    const { fontFamily } = getComputedStyle(scroller);
    this.typesetter = new Typesetter(
      fontFamily,
      FONT_SIZE,
      INDENT,
      new Typesetter(fontFamily, CAPTION_SIZE)
    );
    for (const [i, { characters }] of index.entries())
      this.charactersBefore.push(this.charactersBefore[i] + characters);
    this.measure();
    this.track.className = 'relative';
    this.stops.className = 'stops';
    scroller.append(this.track);
    const { signal } = this.stopped;
    scroller.addEventListener('scroll', () => this.scroll(true), { signal, passive: true });
    scroller.addEventListener('scrollend', () => this.scroll(false), { signal });
    scroller.addEventListener('click', ({ target }) => this.click(target), { signal });
    addEventListener('popstate', () => void this.open(), { signal });
    this.resizing = new ResizeObserver(() => {
      if (this.measure()) this.show(this.place);
    });
    this.rem.style.cssText = 'position:absolute;width:1rem';
    scroller.after(this.rem);
    void this.open().then(() => {
      this.resizing.observe(scroller);
      this.resizing.observe(this.rem);
    });
  }

  destroy(): void {
    this.stopped.abort();
    this.resizing.disconnect();
    cancelAnimationFrame(this.frame);
    this.rem.remove();
    this.track.remove();
  }

  // ─── Text ──────────────────────────────────────────────

  private load(chunk: number): Promise<void> {
    if (this.chunks[chunk]) return Promise.resolve();
    const known = this.loading.get(chunk);
    if (known) return known;
    const loading = fetch(`/all/text/${chunk}`, { signal: this.stopped.signal })
      .then((response) => response.text())
      .then((text) => {
        this.chunks[chunk] = this.typesetter.read(text);
      })
      .finally(() => this.loading.delete(chunk));
    this.loading.set(chunk, loading);
    return loading;
  }

  /** Whether a chunk has loaded. If not, it is loaded next and the pages are drawn again. */
  private has(chunk: number): boolean {
    if (this.chunks[chunk] || chunk === this.index.length) return true;
    if (!this.loading.size) void this.load(chunk).then(() => this.schedule());
    return false;
  }

  /** The entry that a place in the text belongs to. */
  private wordAt({ chunk, word }: Cursor, offset = 0): string {
    const before = word + offset < 0;
    const text = this.chunks[before ? chunk - 1 : chunk];
    if (!text) return '';
    const entry = before ? text.slugs.length - 1 : lastAtOrBefore(text.entries, word + offset);
    return text.slugs[entry];
  }

  private characterAt({ chunk, word }: Cursor): number {
    const text = this.chunks[chunk];
    const share = text ? word / text.words.length : 0;
    return this.charactersBefore[chunk] + (text ? share * this.index[chunk].characters : 0);
  }

  // ─── Pages ─────────────────────────────────────────────

  private get current(): number {
    return Math.round(this.scroller.scrollTop / this.height);
  }

  private get highest(): number {
    return this.lowest + this.starts.length - 1;
  }

  /** Divides the window into columns, and returns whether they changed. */
  private measure(): boolean {
    const { height, grid } = this;
    const rem = pixelsPerRem();
    this.height = this.scroller.clientHeight;
    this.track.style.setProperty('--page-height', `${this.height}px`);
    this.grid = pageGrid(this.scroller.clientWidth / rem, this.height / rem);
    return height !== this.height || grid.columnWidth !== this.grid.columnWidth;
  }

  /** Starts a page with a place in the text and forgets the others. */
  private show(start: Cursor, place = start): void {
    this.place = place;
    this.starts = [start];
    this.lowest = this.anchor = this.current;
    this.total = 0;
    this.clear();
    this.number();
    this.draw();
  }

  private clear(): void {
    this.drawn.clear();
    this.track.replaceChildren(...(this.cover ? [this.cover] : []), this.stops);
  }

  /** Leaves the page in view where it is while the pages below it are replaced. */
  private keepInView(): void {
    if (!this.drawn.get(this.current)?.complete) return;
    this.cover = document.createElement('div');
    this.cover.className = 'cover';
    for (const [number, { element }] of this.drawn) {
      element.style.top = `${number * this.height - this.scroller.scrollTop}px`;
      this.cover.append(element);
    }
  }

  private uncover(): void {
    const { cover } = this;
    this.cover = undefined;
    cover
      ?.animate({ opacity: 0 }, { duration: FADE, easing: 'ease-out', fill: 'forwards' })
      .addEventListener('finish', () => cover.remove());
  }

  /** How many pages some characters fill, or fewer if the track would be too tall. */
  private pagesFor(characters: number): number {
    const { columns, columnWidth, columnHeight } = this.grid;
    const share = characters / this.charactersBefore[this.index.length];
    return Math.ceil(
      Math.min(
        (characters * AREA_PER_CHARACTER) / (columns * columnWidth * columnHeight),
        share * (TALLEST_TRACK / this.height + ROOM)
      )
    );
  }

  /**
   * Numbers the known pages by the text before them, and makes the track long enough for the text
   * after them, if either differs by a tenth from the pages there now. The view doesn't change.
   */
  private number(): void {
    const { current, lowest, starts } = this;
    const all = this.charactersBefore[this.index.length];
    const before = this.pagesFor(this.characterAt(starts[0]));
    const after = this.pagesFor(all - this.characterAt(starts[starts.length - 1]));
    const shift = before - lowest;
    const total = before + starts.length - 1 + after;
    const page = current + shift;
    if (
      Math.abs(shift) * 10 <= page &&
      Math.abs(total - this.total - shift) * 10 <= total - 1 - page
    )
      return;
    this.lowest = before;
    this.anchor += shift;
    this.total = total;
    this.drawn = new Map([...this.drawn].map(([number, drawn]) => [number + shift, drawn]));
    for (const [number, { element }] of this.drawn) element.style.top = `${number * this.height}px`;
    this.stops.innerHTML = '<div></div>'.repeat(total);
    this.scroller.scrollTop = page * this.height;
  }

  /** Lays out a known page or the one before them, or returns nothing if its text has to load. */
  private layOut(number: number): string | undefined {
    if (number < this.lowest) {
      const start = startOfPageBefore(this.chunks, this.starts[0], this.grid, this.typesetter);
      if (!this.has(start.chunk)) return undefined;
      this.starts.unshift(start);
      this.lowest--;
    }
    const [start, after] = this.starts.slice(number - this.lowest);
    const end = number < this.anchor ? after : undefined;
    const { columns, next } = layOutPage(this.chunks, start, this.grid, this.typesetter, end);
    if (!this.has(next.chunk)) return undefined;
    if (number === this.highest) this.starts.push(next);
    const words = new Set([this.wordAt(start), this.wordAt(next, -1)]);
    return `${this.head(words)}<div>${columns.join('')}</div>`;
  }

  private head(words: Iterable<string>): string {
    const spans = Array.from(words, (word) => `<span>${word.replace(/_/g, ' ')}</span>`);
    return `<header>${spans.join('')}</header>`;
  }

  private exists(number: number): boolean {
    const [{ chunk, word }] = this.starts;
    const isFirst = !chunk && !word;
    const isLast = this.starts[this.starts.length - 1].chunk === this.index.length;
    return number >= (isFirst ? this.lowest : 0) && number < (isLast ? this.highest : this.total);
  }

  /** The character that a page would start with if the rest of the track were filled evenly. */
  private guess(number: number): number {
    const known = Math.min(Math.max(number, this.lowest), this.highest);
    const character = this.characterAt(this.starts[known - this.lowest]);
    if (number <= known) return known ? (character * number) / known : 0;
    const after = this.charactersBefore[this.index.length] - character;
    return character + (after * (number - known)) / (this.total - known);
  }

  /** Whether the reader has gone too far from the known pages to lay out those between. */
  private isFar(number: number): boolean {
    const [{ chunk, word }] = this.starts;
    const last = this.starts[this.starts.length - 1].chunk;
    return (
      number > this.highest + LONGEST_WALK ||
      number < this.lowest - LONGEST_WALK ||
      (this.guessed &&
        ((number < LONGEST_WALK && chunk + word > 0) ||
          (number >= this.total - LONGEST_WALK && last < this.index.length)))
    );
  }

  /**
   * Starts a page far from the known ones with an entry about as far into the dictionary. Near the
   * first page or the last, the pages are counted from there.
   */
  private land(number: number): boolean {
    const isLast = number >= this.total - LONGEST_WALK;
    if (isLast || number < LONGEST_WALK) {
      const chunk = isLast ? this.index.length : 0;
      this.starts = [{ chunk, word: 0, offset: 0, waiting: [] }];
      this.lowest = this.anchor = isLast ? this.total : 0;
      this.clear();
      return true;
    }
    const character = this.guess(number);
    const chunk = lastAtOrBefore(this.charactersBefore, character);
    if (!this.has(chunk)) return false;
    const text = this.chunks[chunk];
    if (!text) return false;
    const share = (character - this.charactersBefore[chunk]) / this.index[chunk].characters;
    const entry = lastAtOrBefore(text.entries, share * text.words.length);
    this.starts = [{ chunk, word: text.entries[entry], offset: 0, waiting: [] }];
    this.lowest = this.anchor = number;
    this.guessed = true;
    this.clear();
    return true;
  }

  private scroll(scrolling: boolean): void {
    this.scrolling = scrolling;
    this.schedule();
  }

  private schedule(): void {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  /** Lays out the page that the reader needs most, and leaves the next one for the next frame. */
  private draw(): void {
    if (!this.starts.length) return;
    if (this.drawn.get(this.current)?.complete && !this.scrolling) this.arrive();
    const { current, drawn } = this;
    const isLost = this.isFar(current) && !this.land(current);
    const numbers = DRAWN.map((step) => current + step).filter((number) => this.exists(number));
    for (const [number, { element }] of drawn)
      if (!numbers.includes(number)) {
        element.remove();
        drawn.delete(number);
      }
    for (const number of numbers) if (!drawn.has(number)) this.drawBlank(number);
    if (isLost) return;
    const number =
      current > this.highest
        ? this.highest
        : current < this.lowest
          ? this.lowest - 1
          : numbers.find((beside) => !drawn.get(beside)?.complete);
    if (number === undefined) {
      const [{ chunk }] = this.starts;
      if (this.has(Math.max(0, chunk - 1)))
        this.has(Math.min(this.index.length, this.starts[this.starts.length - 1].chunk + 1));
      return;
    }
    if (!this.exists(number)) return;
    const html = this.layOut(number);
    if (!html) return;
    const page = drawn.get(number);
    if (page) {
      page.element.innerHTML = html;
      page.complete = true;
      if (this.opened)
        page.element
          .querySelector(`[data-start="${this.opened.chunk}-${this.opened.word}"] > *`)
          ?.setAttribute('aria-current', 'location');
      if (number === current) this.uncover();
    }
    this.schedule();
  }

  /** Draws a page whose text is not known yet, with a word from about that place. */
  private drawBlank(number: number): void {
    const { columns, columnWidth } = this.grid;
    const element = document.createElement('section');
    element.style.cssText = `top:${number * this.height}px;--columns:${columns};--column-width:${columnWidth}rem`;
    const chunk = lastAtOrBefore(this.charactersBefore, this.guess(number));
    element.innerHTML = this.head([this.index[chunk].headword]);
    this.track.append(element);
    this.drawn.set(number, { element, complete: false });
  }

  // ─── The address ───────────────────────────────────────

  /** Puts the opened word in the address, or the first word on the page if it isn't in view. */
  private arrive(): void {
    this.guessed = false;
    this.number();
    const [start, end] = this.starts.slice(this.current - this.lowest);
    const entries = this.entriesBetween(start, end);
    const { opened } = this;
    this.place =
      entries.find(({ chunk, word }) => chunk === opened?.chunk && word === opened.word) ??
      entries[0] ??
      start;
    const slug = this.wordAt(this.place);
    if (decodeURIComponent(location.hash.slice(1)) !== slug)
      history.replaceState(history.state, '', `#${encodeURIComponent(slug)}`);
    this.visited.set(this.entry, { start, place: this.place, opened: this.opened });
  }

  private entriesBetween(start: Cursor, end: Cursor): Cursor[] {
    const entries: Cursor[] = [];
    for (let { chunk } = start; chunk <= end.chunk; chunk++)
      for (const word of this.chunks[chunk]?.entries ?? []) {
        const isAfter = chunk > start.chunk || word > start.word - (start.offset ? 0 : 1);
        if (isAfter && (chunk < end.chunk || word < end.word))
          entries.push({ chunk, word, offset: 0, waiting: [] });
      }
    return entries;
  }

  private click(target: EventTarget | null): void {
    const line = target instanceof Element && target.closest('section > div > div > *');
    const column = line && line.parentElement;
    if (!column) return;
    this.clicked = {
      column: Array.from(column.parentElement?.children ?? []).indexOf(column),
      top: (line.getBoundingClientRect().top - column.getBoundingClientRect().top) / pixelsPerRem(),
    };
  }

  /** Shows the word in the address, or the same page as before after Back and Forward. */
  private async open(): Promise<void> {
    const visit = ++this.visits;
    const entry = navigation.currentEntry?.key ?? '';
    const visited = entry === this.entry ? undefined : this.visited.get(entry);
    this.entry = entry;
    const { clicked } = this;
    this.clicked = undefined;
    if (visited) {
      this.opened = visited.opened;
      this.keepInView();
      this.show(visited.start, visited.place);
      return;
    }
    const slug = decodeURIComponent(location.hash.slice(1));
    const key = filingKey(slug);
    const after = this.index.findIndex(({ first }) => first > key);
    const chunk = Math.max(0, (after < 0 ? this.index.length : after) - 1);
    await Promise.all([this.load(chunk), clicked && chunk && this.load(chunk - 1)]);
    const text = this.chunks[chunk];
    if (!text || visit !== this.visits) return;
    let found = text.slugs.indexOf(slug);
    if (found < 0) found = text.slugs.findIndex((other) => filingKey(other) >= key);
    if (found < 0) found = text.slugs.length - 1;
    const place = { chunk, word: text.entries[found], offset: 0, waiting: [] };
    let start: Cursor = place;
    if (clicked)
      for (;;) {
        start = startOfPageAround(this.chunks, place, clicked, this.grid, this.typesetter);
        if (this.chunks[start.chunk]) break;
        await this.load(start.chunk);
        if (visit !== this.visits) return;
      }
    this.opened = slug ? place : undefined;
    this.keepInView();
    this.show(start, place);
  }
}
