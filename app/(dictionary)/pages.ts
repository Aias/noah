import { HEADWORD, readBookmarks } from './bookmarks';
import { CONTENTS, contentsPages } from './contents';
import {
  AUTHORS,
  chunkFor,
  filingKey,
  GALLERY,
  hrefOf,
  isInGallery,
  isPlate,
  isSection,
  SIGN,
  type ChunkSummary,
  type DictionaryChunk,
} from './format';
import { keyLine, SHOWS_KEY } from './key-line';
import {
  CAPTION_SIZE,
  FONT_SIZE,
  headwordAt,
  INDENT,
  isBefore,
  lastAtOrBefore,
  layOutPage,
  layOutWhole,
  meaningAt,
  pageGrid,
  startOfPageAround,
  startOfPageBefore,
  type Cursor,
  type Grid,
  type Spot,
} from './layout-page';
import { noteHtml, plateHtml, startOfPlates } from './plates';
import { pixelsPerRem, Typesetter, type Chunk } from './text';
import { TITLE_PAGE } from './title-page';
import { fadeIn, fadeOut } from './transition';
import { getWordAtPoint, lookupWord } from './words';

/** The page in view and those drawn beside it, in the order in which they are laid out. */
const DRAWN = [0, 1, -1, 2, -2];
/** A page at most this far from the known ones is reached by laying out those between. */
const LONGEST_WALK = 8;
/** Square rems that a character takes, on average over the whole dictionary. */
const AREA_PER_CHARACTER = 0.43;
/** Chrome misplaces text more than 2^24 device pixels down, and phones have up to 4 for each pixel. */
const TALLEST_TRACK = 4_000_000;
/** Pages to scroll through on each side where the track is too short for all of them. */
const ROOM = 100;
/** Where the title page stands, before the first word. The contents follow it, a word for each page. */
const TITLE: Cursor = { chunk: -1, word: 0, offset: 0, waiting: [] };
const FIRST: Cursor = { ...TITLE, chunk: 0 };
/** Rems that a list takes beside the pages of the gallery or of an author. */
const LIST_WIDTH = 15;
/** Milliseconds that the pointer stays on a word before its page is laid out. */
const REST = 50;

/** The sections and entries of the book, in chunks that load as the reader comes to them. */
interface Edition {
  index: ReadonlyArray<ChunkSummary>;
  chunks: Array<Chunk | undefined>;
  /** Characters before each chunk, and in all of them. */
  charactersBefore: number[];
  loading: Map<number, Promise<void>>;
  /** The author, if it contains only the definitions that quote one. */
  author?: Author;
}

interface Author {
  slug: string;
  name: string;
}

function editionOf(index: ReadonlyArray<ChunkSummary>): Edition {
  const charactersBefore = [0];
  for (const [i, { characters }] of index.entries())
    charactersBefore.push(charactersBefore[i] + characters);
  return { index, chunks: [], charactersBefore, loading: new Map() };
}

/** The definitions that quote an author, or nothing if the list of authors has no such slug. */
async function quotationsFrom(slug: string): Promise<Edition | undefined> {
  const { default: authors } = await import('~/data/authors.json');
  const author = authors.find((other) => other.slug === slug);
  return author && { ...editionOf(author.chunks), author };
}

interface Page {
  edition: Edition;
  start: Cursor;
  /** The headword that starts the page after a resize. */
  place: Cursor;
  /** The headword or the meaning that is marked. */
  opened?: Cursor;
}

/** A word and the line that it stands on. */
interface Hovered {
  word: string;
  line: Element;
}

function lineOf(target: EventTarget | null): Element | undefined {
  const line =
    target instanceof Element && target.closest('.dictionary section > div > div > div > *');
  return line || undefined;
}

function spotOf(line: Element): Spot {
  const lines = line.parentElement;
  const column = lines?.parentElement;
  return {
    column: Array.from(column?.parentElement?.children ?? []).findIndex((item) => item === column),
    top:
      (line.getBoundingClientRect().top - (lines?.getBoundingClientRect().top ?? 0)) /
      pixelsPerRem(),
  };
}

/**
 * Shows the dictionary as pages the size of the window. The word in the address starts a page, and
 * the others are laid out from there in both directions as the reader scrolls. The track that they
 * stand on is about as tall as the whole dictionary.
 */
export class Pages {
  private typesetter: Typesetter;
  private height = 0;
  private grid: Grid = { columns: 0, columnWidth: 0, columnHeight: 0, platesWidth: 0 };
  private dictionary: Edition;
  private thesaurus: Edition;
  private contents: string[] = [];
  /** The book in view. */
  private edition: Edition;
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
  /** The pages that were in view, until the one that takes their place is drawn. */
  private leaving: HTMLElement[] = [];
  private hiding: Animation[] = [];
  /** When the page that was in view began to leave. */
  private left = 0;
  /** Lasts until the page in view has arrived. */
  private settling?: Promise<unknown>;
  /** The word that starts the page after a resize. */
  private place = TITLE;
  /** The headword or the meaning that is marked. */
  private opened?: Cursor;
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
    private onMove: (id: string, isThesaurus: boolean, author?: string) => void
  ) {
    this.edition = this.dictionary = editionOf(index);
    this.thesaurus = editionOf(index.map((chunk) => ({ ...chunk, ...chunk.thesaurus })));
    const { fontFamily } = getComputedStyle(scroller);
    this.typesetter = new Typesetter(
      fontFamily,
      FONT_SIZE,
      INDENT,
      new Typesetter(fontFamily, CAPTION_SIZE)
    );
    this.track.className = 'relative';
    this.stops.className = 'stops';
    this.track.append(this.stops);
    scroller.append(this.track);
    this.measure();
    const { signal } = this.stopped;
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

  /** The pages before the text. */
  private get front(): string[] {
    return this.edition.author ? [] : [TITLE_PAGE, ...this.contents];
  }

  private get first(): Cursor {
    return this.edition.author ? FIRST : TITLE;
  }

  private get startsAtFirst(): boolean {
    const [{ chunk, word }] = this.starts;
    return chunk === this.first.chunk && !word;
  }

  /** The whole book that the next word opens in. */
  private get book(): Edition {
    return this.edition === this.thesaurus ? this.thesaurus : this.dictionary;
  }

  private report(id: string): void {
    this.onMove(id, this.edition === this.thesaurus, this.edition.author?.slug);
  }

  // ─── Text ──────────────────────────────────────────────

  private load(chunk: number, { index, chunks, loading }: Edition): Promise<void> {
    if (chunks[chunk]) return Promise.resolve();
    const known = loading.get(chunk);
    if (known) return known;
    const text = fetch(`/text/${index[chunk].file}`, { signal: this.stopped.signal })
      .then((response) => {
        // The files of an older version are gone once a newer one is published.
        if (response.status === 404) location.reload();
        if (!response.ok) throw new Error(`Text ${chunk} did not load`);
        return response.text();
      })
      .then(async (text) => {
        // A type sample is measured in its own typeface, which loads only here.
        if (text.includes(`${SIGN}<`))
          await Promise.allSettled(Array.from(document.fonts, (font) => font.load()));
        chunks[chunk] = this.typesetter.read(text);
      })
      .finally(() => loading.delete(chunk));
    loading.set(chunk, text);
    return text;
  }

  /** Whether a chunk has loaded. If not, it is loaded next and the pages are drawn again. */
  private has(chunk: number): boolean {
    const { index, chunks, loading } = this.edition;
    if (chunks[chunk] || chunk < 0 || chunk === index.length) return true;
    if (!loading.size) void this.load(chunk, this.edition).then(() => this.schedule());
    return false;
  }

  /** The slug of the entry or section that a place in the text belongs to. */
  private slugAt({ chunk, word }: Cursor, offset = 0): string {
    if (chunk < 0) return word ? CONTENTS : '';
    const before = word + offset < 0;
    const text = this.edition.chunks[before ? chunk - 1 : chunk];
    if (!text) return '';
    const entry = before ? text.slugs.length - 1 : lastAtOrBefore(text.entries, word + offset);
    return text.slugs[entry];
  }

  /** What stands over a page for a place on it. */
  private titleAt(place: Cursor, offset = 0): string {
    const slug = this.slugAt(place, offset);
    const { index } = this.edition;
    return isSection(slug) ? index[chunkFor(slug, index)].headword : slug.replace(/_/g, ' ');
  }

  /** The id of the headword or section that a place in the book belongs to. */
  private headwordAt(place: Cursor): string {
    const text = this.edition.chunks[place.chunk];
    return text ? headwordAt(text, place.word) : this.slugAt(place);
  }

  private characterAt({ chunk, word }: Cursor): number {
    if (chunk < 0) return 0;
    const { index, chunks, charactersBefore } = this.edition;
    const text = chunks[chunk];
    const share = text ? word / text.words.length : 0;
    return charactersBefore[chunk] + (text ? share * index[chunk].characters : 0);
  }

  private get characters(): number {
    return this.edition.charactersBefore[this.edition.index.length];
  }

  // ─── Pages ─────────────────────────────────────────────

  private get current(): number {
    return Math.round(this.scroller.scrollTop / this.height);
  }

  private get highest(): number {
    return this.lowest + this.starts.length - 1;
  }

  /** Rems that a list takes beside the pages, which a phone shows over them. */
  private get listWidth(): number {
    return matchMedia('(width < 40rem)').matches ? 0 : LIST_WIDTH;
  }

  /** Rems from the edge of the window to the pages. */
  private get inset(): number {
    return this.edition.author ? this.listWidth : 0;
  }

  /** Divides the window into columns, and returns whether they changed. */
  private measure(): boolean {
    const { height, grid } = this;
    const rem = pixelsPerRem();
    this.height = this.scroller.clientHeight;
    this.track.style.setProperty('--page-height', `${this.height}px`);
    const width = this.scroller.clientWidth / rem - this.inset;
    this.grid = pageGrid(width, this.height / rem, this.listWidth);
    const changed = height !== this.height || grid.columnWidth !== this.grid.columnWidth;
    if (changed) {
      this.prepared = undefined;
      const heading = this.head(['Contents']);
      this.contents = contentsPages(this.contentsHtml, this.track).map((page) => heading + page);
    }
    return changed;
  }

  /** Shows a page, or the current place at the start of one, and forgets the others. */
  private show(page?: Page): void {
    if (page) {
      ({ edition: this.edition, place: this.place, opened: this.opened } = page);
      this.measure();
    }
    const start = page?.start ?? this.place;
    const lastBefore = this.front.length - 1;
    this.starts = [start.chunk < 0 ? { ...start, word: Math.min(start.word, lastBefore) } : start];
    this.lowest = this.anchor = this.current;
    this.total = 0;
    this.clear();
    const { scrollTop } = this.scroller;
    this.number();
    const shift = this.scroller.scrollTop - scrollTop;
    for (const { style } of this.leaving) style.top = `${parseFloat(style.top) + shift}px`;
    this.draw();
  }

  private clear(): void {
    for (const { element } of this.drawn.values()) element.remove();
    this.drawn.clear();
  }

  /** Starts to hide the page in view, and forgets it. */
  private leave(): void {
    if (!this.drawn.get(this.current)?.complete) return;
    const { scrollTop } = this.scroller;
    for (const [number, { element }] of this.drawn)
      if (Math.abs(number * this.height - scrollTop) < this.height) {
        this.leaving.push(element);
        this.drawn.delete(number);
      }
    this.starts = [];
    this.clear();
    this.hiding = this.leaving.flatMap(fadeOut);
    this.left = performance.now();
  }

  /** Reveals the page that takes the place of the one that left. */
  private arrive(page: HTMLElement): void {
    const { leaving, hiding, left } = this;
    if (!leaving.length) return;
    this.leaving = [];
    const animations = [...hiding, ...fadeIn(page, leaving, performance.now() - left)];
    const settling = Promise.allSettled(animations.map(({ finished }) => finished));
    this.settling = settling;
    void settling.then(() => {
      for (const element of leaving) element.remove();
      if (this.settling !== settling) return;
      this.settling = undefined;
      this.schedule();
    });
  }

  /** How many pages some characters fill, or fewer if the track would be too tall. */
  private pagesFor(characters: number): number {
    const { columns, columnWidth, columnHeight } = this.grid;
    const share = characters / this.characters;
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
    const [{ chunk, word }] = starts;
    const before =
      chunk < 0 ? word : this.front.length + this.pagesFor(this.characterAt(starts[0]));
    const after = this.pagesFor(this.characters - this.characterAt(starts[starts.length - 1]));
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
    const { children } = this.stops;
    while (children.length > total) children[total].remove();
    this.stops.insertAdjacentHTML('beforeend', '<div></div>'.repeat(total - children.length));
    this.scroller.scrollTop = page * this.height;
  }

  /** Lays out a known page or the one before them, or returns nothing if its text has to load. */
  private layOut(number: number): string | undefined {
    if (number < this.lowest) {
      const [first] = this.starts;
      const wordAfter = first.chunk < 0 ? first.word : this.front.length;
      const start =
        first.chunk < 0 || (!first.chunk && !first.word)
          ? { ...TITLE, word: wordAfter - 1 }
          : startOfPageBefore(this.edition.chunks, first, this.grid, this.typesetter);
      if (!this.has(start.chunk)) return undefined;
      this.starts.unshift(start);
      this.lowest--;
    }
    const [start, after] = this.starts.slice(number - this.lowest);
    if (start.chunk < 0) {
      const word = start.word + 1;
      if (!after) this.starts.push(word < this.front.length ? { ...TITLE, word } : FIRST);
      return this.front[start.word];
    }
    const end = number < this.anchor ? after : undefined;
    const { author, index, chunks } = this.edition;
    const page = layOutPage(chunks, start, this.grid, this.typesetter, end);
    const { html, next } = page;
    if (!this.has(next.chunk)) return undefined;
    if (number === this.highest) this.starts.push(next);
    const [first, last] = [this.titleAt(start), this.titleAt(next, -1)];
    if (isInGallery(this.slugAt(start))) return this.galleryHead(first, last) + html;
    const foot = SHOWS_KEY ? keyLine(number, this.scroller.clientWidth / pixelsPerRem()) : '';
    if (!author) return this.head(new Set([first, last])) + html + foot;
    const isWhole = !start.chunk && !start.word && next.chunk === index.length;
    if (isWhole)
      return this.head([author.name]) + layOutWhole(chunks, this.grid, this.typesetter) + foot;
    const isWide = page.paragraphs.some(({ column }) => column);
    return this.head(isWide ? [first, author.name, last] : [author.name]) + html + foot;
  }

  /** The subjects at the edges and the title of the gallery between them, which its first page shows below. */
  private galleryHead(first: string, last: string): string {
    const title = this.titleAt({ ...FIRST, chunk: chunkFor(GALLERY, this.edition.index) });
    if (first === title) return this.head([last, '', '']);
    return this.head([first, title, last === first ? '' : last]);
  }

  private head(words: Iterable<string>): string {
    const spans = Array.from(
      words,
      (word) =>
        `<span>${word && `<button type="button" aria-haspopup="dialog">${word}</button>`}</span>`
    );
    return `<header>${spans.join('')}</header>`;
  }

  private exists(number: number): boolean {
    const isLast = this.starts[this.starts.length - 1].chunk === this.edition.index.length;
    return (
      number >= (this.startsAtFirst ? this.lowest : 0) &&
      number < (isLast ? this.highest : this.total)
    );
  }

  /** The character that a page would start with if the rest of the track were filled evenly. */
  private guess(number: number): number {
    const known = Math.min(Math.max(number, this.lowest), this.highest);
    const character = this.characterAt(this.starts[known - this.lowest]);
    if (number <= known) return known ? (character * number) / known : 0;
    const after = this.characters - character;
    return character + (after * (number - known)) / (this.total - known);
  }

  /** Whether the reader has gone too far from the known pages to lay out those between. */
  private isFar(number: number): boolean {
    const last = this.starts[this.starts.length - 1].chunk;
    return (
      number > this.highest + LONGEST_WALK ||
      number < this.lowest - LONGEST_WALK ||
      (this.guessed &&
        ((number < LONGEST_WALK && !this.startsAtFirst) ||
          (number >= this.total - LONGEST_WALK && last < this.edition.index.length)))
    );
  }

  /**
   * Starts a page far from the known ones with an entry about as far into the dictionary. Near the
   * first page or the last, the pages are counted from there.
   */
  private land(number: number): boolean {
    const { index, chunks, charactersBefore } = this.edition;
    const isLast = number >= this.total - LONGEST_WALK;
    if (isLast || number < LONGEST_WALK) {
      this.starts = [isLast ? { ...FIRST, chunk: index.length } : this.first];
      this.lowest = this.anchor = isLast ? this.total : 0;
      this.clear();
      return true;
    }
    const character = this.guess(number);
    const chunk = lastAtOrBefore(charactersBefore, character);
    if (!this.has(chunk)) return false;
    const text = chunks[chunk];
    if (!text) return false;
    const share = (character - charactersBefore[chunk]) / index[chunk].characters;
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
    if (this.drawn.get(this.current)?.complete && !this.scrolling) this.updateAddress();
    else this.report(this.chunkNear(this.current)?.first ?? '');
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
        this.has(
          Math.min(this.edition.index.length, this.starts[this.starts.length - 1].chunk + 1)
        );
      return;
    }
    if (!this.exists(number) || (this.settling && number !== current)) return;
    const html = this.layOut(number);
    if (!html) return;
    const page = drawn.get(number);
    if (page) {
      page.element.innerHTML = html;
      page.complete = true;
      this.markBookmarks();
      const place = `"${this.opened?.chunk}-${this.opened?.word}"`;
      const at = `[data-start=${place}]`;
      const meaning = `[data-paragraph=${place}] > :nth-child(1 of .font-bold, .italic)`;
      if (this.opened)
        page.element
          .querySelector(`${at}${HEADWORD}, .plates a${at}, ${meaning}`)
          ?.setAttribute('aria-current', 'location');
      if (number === current) this.arrive(page.element);
    }
    this.schedule();
  }

  private chunkNear(number: number): ChunkSummary | undefined {
    if (!number) return undefined;
    const { index, charactersBefore } = this.edition;
    return index[lastAtOrBefore(charactersBefore, this.guess(number))];
  }

  private markBookmarks(): void {
    const ids = new Set(readBookmarks().split(' '));
    for (const button of this.track.querySelectorAll<HTMLButtonElement>('.bookmark'))
      button.setAttribute('aria-pressed', `${ids.has(button.value)}`);
  }

  /** Draws a page whose text is not known yet, with a word from about that place. */
  private drawBlank(number: number): void {
    const { columns, columnWidth } = this.grid;
    const element = document.createElement('section');
    element.style.cssText = `top:${number * this.height}px;left:${this.inset}rem;--columns:${columns};--column-width:${columnWidth}rem;--indent:${INDENT}rem`;
    element.innerHTML = this.head([this.chunkNear(number)?.headword ?? '']);
    this.track.append(element);
    this.drawn.set(number, { element, complete: false });
  }

  // ─── The address ───────────────────────────────────────

  /** Puts the opened word in the address, or the first word on the page if it isn't in view. */
  private updateAddress(): void {
    this.guessed = false;
    this.number();
    const [start, end] = this.starts.slice(this.current - this.lowest);
    const headwords = this.headwordsBetween(start, end);
    const { opened } = this;
    this.place =
      opened && !isBefore(opened, start) && isBefore(opened, end)
        ? (headwords.findLast((headword) => !isBefore(opened, headword)) ?? opened)
        : (headwords[0] ?? start);
    const id = this.headwordAt(this.place);
    const { author } = this.edition;
    const address = author ? AUTHORS + author.slug : id;
    if (decodeURIComponent(location.hash.slice(1)) !== address)
      history.replaceState(history.state, '', address ? hrefOf(address) : '/');
    this.visited.set(this.entry, { edition: this.edition, start, place: this.place, opened });
    this.report(id);
  }

  private headwordsBetween(start: Cursor, end: Cursor): Cursor[] {
    const headwords: Cursor[] = [];
    for (let { chunk } = start; chunk <= end.chunk; chunk++) {
      // A headword without text starts where the next one does.
      const starts = this.edition.chunks[chunk]?.headwords.flatMap((words) =>
        words.filter((word, i) => word < words[i + 1])
      );
      for (const word of starts ?? []) {
        const isAfter = chunk > start.chunk || word > start.word - (start.offset ? 0 : 1);
        if (isAfter && (chunk < end.chunk || word < end.word))
          headwords.push({ chunk, word, offset: 0, waiting: [] });
      }
    }
    return headwords;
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
    const page = this.find(slug, this.book, line);
    this.prepared = { slug, line, page };
    await page.catch(() => (this.prepared = undefined));
  }

  /** Loads the page for a headword, which stands near a line of the page in view if one is given. */
  private async find(id: string, edition: Edition, line?: Element): Promise<Page> {
    if (!id || id === CONTENTS) {
      const start = { ...TITLE, word: id ? 1 : 0 };
      return { edition, start, place: start };
    }
    if (id.startsWith(AUTHORS)) {
      const quotations = await quotationsFrom(id.slice(AUTHORS.length));
      if (quotations) {
        await this.load(0, quotations);
        return { edition: quotations, start: FIRST, place: FIRST };
      }
    }
    const { index, chunks } = edition;
    const spot = line && !isInGallery(id) ? spotOf(line) : undefined;
    const [slug, number = '1', meaning = ''] = isSection(id) ? [id] : id.split('/');
    const chunk = chunkFor(slug, index);
    await Promise.all([this.load(chunk, edition), spot && chunk && this.load(chunk - 1, edition)]);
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
    const opened = { ...place, word: meaningAt(text, meaning, first, next) ?? place.word };
    for (;;) {
      const { grid, typesetter } = this;
      const start = isPlate(id)
        ? startOfPlates(chunks, place, grid, typesetter)
        : spot
          ? startOfPageAround(chunks, place, spot, grid, typesetter)
          : place;
      const { next } = layOutPage(chunks, start, grid, typesetter);
      if (!chunks[next.chunk] && next.chunk < index.length) await this.load(next.chunk, edition);
      else if (place === opened || isBefore(opened, next)) return { edition, start, place, opened };
      else place = opened;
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
    this.clicked = this.prepared = this.searched = undefined;
    this.leave();
    if (visited) {
      this.show(visited);
      return;
    }
    const slug = decodeURIComponent(location.hash.slice(1));
    const isPrepared = prepared?.slug === slug && prepared.line === clicked;
    if (!isPrepared) await Promise.all(this.hiding.map(({ ready }) => ready));
    const page = await (isPrepared ? prepared.page : this.find(slug, book, clicked)).catch(
      () => undefined
    );
    if (entry === this.entry) this.show(page);
  }

  /** Shows the thesaurus or the dictionary, open at the same word. */
  showThesaurus(isShown: boolean): void {
    if (this.edition.author) {
      // Back returns to the author.
      this.searchThesaurus();
      location.assign(hrefOf(this.headwordAt(this.place)));
      return;
    }
    this.opening = this.opening.then(async () => {
      const { entry } = this;
      const id = this.headwordAt(this.place);
      this.leave();
      const book = isShown ? this.thesaurus : this.dictionary;
      const page = await this.find(id, book).catch(() => undefined);
      if (entry === this.entry) this.show(page);
    });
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
    const slug = decodeURIComponent(hash.slice(1));
    const chunk = chunkFor(slug, edition.index);
    await this.load(chunk, edition);
    const text = edition.chunks[chunk];
    return text ? plateHtml(typesetter, text, slug) : '';
  }

  /** Makes the next word open in the thesaurus. */
  searchThesaurus(): void {
    this.searched = this.thesaurus;
  }
}
