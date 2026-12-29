import { markBookmarks } from './bookmarks';
import { startAt, type Opened, type Page } from './find-page';
import { markFound } from './found-marks';
import { layOutPage, layOutWhole, markPlace } from './layout-page';
import { startOfPageBefore } from './page-starts';
import { cursorAt, FIRST, isEnd, lastAtOrBefore, TITLE, type Cursor, type Layout } from './place';
import { headHtml, type Track } from './track';
import { changeWord, fadeIn, fadeOut } from './transition';
import { pixelsPerRem } from './typesetter';

/** Text at most this many windows from the known text is reached by laying out what is between. */
const LONGEST_WALK = 8;

/** Draws the pages in view and around it, one for each frame, as the reader scrolls. */
export class View {
  /** The pages that were in view, until the one that takes their place is drawn. */
  private leaving: HTMLElement[] = [];
  hiding: Animation[] = [];
  /** When the page that was in view began to leave. */
  private left = 0;
  /** Lasts until the page in view has arrived. */
  private settling?: Promise<unknown>;
  /** The word that starts the page after a resize. */
  place = TITLE;
  opened?: Opened;
  /** Whether the known pages were placed by a guess since the reader last stopped. */
  private guessed = false;
  scrolling = false;
  private frame = 0;

  constructor(
    readonly track: Track,
    signal: AbortSignal,
    /** Hears that the reader stopped at pages that are drawn. */
    private onStop: () => void,
    /** Hears the first word of a chunk that the reader is near. */
    private onPass: (id: string) => void
  ) {
    const { scroller } = track;
    scroller.addEventListener('scroll', () => this.scroll(true), { signal, passive: true });
    scroller.addEventListener('scrollend', () => this.scroll(false), { signal });
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.track.element.remove();
  }

  /** Whether a chunk has loaded. If not, it is loaded next and the pages are drawn again. */
  private has(chunk: number): boolean {
    const { edition } = this.track;
    if (edition.chunks[chunk] || chunk < 0 || chunk === edition.index.length) return true;
    if (!edition.isLoading) void edition.load(chunk).then(() => this.schedule());
    return false;
  }

  /** Shows a page, or the current place at the start of one, and forgets the others. */
  show(page?: Page): void {
    const { track } = this;
    if (page) {
      this.outline(undefined);
      ({ edition: track.edition, place: this.place, opened: this.opened } = page);
      this.outline(page.opened?.outlined);
      track.measure();
    }
    const { start, offset = 0 } = page ?? startAt(this.place, track.edition, track.grid);
    const lastBefore = track.front.length - 1;
    const { scrollTop } = track.scroller;
    track.startFrom(
      start.chunk < 0 ? { ...start, word: Math.min(start.word, lastBefore) } : start,
      scrollTop - (track.isSmooth(start.chunk) ? offset : 0)
    );
    track.total = 0;
    track.namedAt = undefined;
    track.number();
    const shift = track.scroller.scrollTop - scrollTop;
    for (const { style } of this.leaving) style.top = `${parseFloat(style.top) + shift}px`;
    this.draw();
  }

  /** Outlines some letters in the text that was opened. */
  private outline(outlined: Opened['outlined']): void {
    const text = this.opened && this.track.edition.chunks[this.opened.chunk];
    if (text) text.outlined = outlined;
  }

  /** Marks a place as if it had been opened there, and leaves the pages as they are. */
  select(opened: Opened): void {
    this.opened = opened;
    markPlace(this.track.element, opened);
    this.schedule();
  }

  /** Starts to hide the page in view, and forgets it. */
  leave(): void {
    const { track } = this;
    const { inView } = track;
    if (!inView.length) return;
    for (const [start, { element }] of inView) {
      this.leaving.push(element);
      track.drawn.delete(start);
    }
    track.starts = [];
    track.clear();
    this.hiding = this.leaving.flatMap(fadeOut);
    this.left = performance.now();
  }

  /** Reveals the page that takes the place of the one that left. */
  private arrive(): void {
    const { leaving, hiding, left } = this;
    const pages = this.track.inView.map(([, { element }]) => element);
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

  /**
   * Lays out and draws a known page, the one before them for -1, or the one after them. Returns
   * whether its text has loaded.
   */
  private layOut(index: number): boolean {
    const { track } = this;
    const { starts, edition, grid } = track;
    let start = starts[Math.max(0, index)];
    let end = index < track.anchor ? starts[index + 1] : undefined;
    if (index < 0) {
      const isFront = start.chunk < 0 || (!start.chunk && !start.word);
      const wordAfter = start.chunk < 0 ? start.word : track.front.length;
      end = start;
      start = isFront
        ? cursorAt(-1, wordAfter - 1)
        : startOfPageBefore(edition.chunks, start, grid);
    }
    if (!this.has(start.chunk)) return false;
    const page = this.pageFrom(start, end);
    if (!track.isSmooth(start.chunk) && !this.has(page.next.chunk)) return false;
    const element = track.add(index, start, page);
    markBookmarks(element);
    markFound(element);
    if (this.opened) markPlace(element, this.opened);
    return true;
  }

  /** The page that starts at a place, or the stretch of a smooth text, with its height in pixels. */
  private pageFrom(start: Cursor, end?: Cursor): Layout {
    const { track } = this;
    const { edition, front, grid } = track;
    const { chunks, index, title } = edition;
    if (start.chunk < 0) {
      const word = start.word + 1;
      const next = word < front.length ? cursorAt(-1, word) : FIRST;
      return { ...front[start.word], places: [], next };
    }
    const page = layOutPage(chunks, start, grid, end);
    const { next } = page;
    const room = track.height - track.head;
    const isWhole = title && !start.chunk && !start.word && isEnd(next, index);
    if (track.isSmooth(start.chunk)) {
      const height = Math.round(page.height * pixelsPerRem());
      if (!isWhole || height > room) return { ...page, height };
      return { ...page, html: layOutWhole(chunks, grid), height: room };
    }
    const [first, last] = [edition.titleAt(start), edition.titleAt(next, -1)];
    const isWide = page.places.some(({ column }) => column);
    let words: Iterable<string> = new Set([first, last]);
    if (title) words = isWide && !isWhole ? [first, title, last] : [title];
    const html = isWhole ? layOutWhole(chunks, grid) : page.html;
    return { ...page, html: headHtml(words) + html, height: track.height };
  }

  /**
   * Names the first and the last word in view over a text that scrolls smoothly. They change once
   * for each window that the reader scrolls, as if they turned a page, and when a view that was
   * still loading is complete.
   */
  private nameSmooth(isComplete: boolean): void {
    const { track } = this;
    if (track.smooth.hidden) return;
    const { edition, namedAt, inView } = track;
    const { scrollTop } = track.scroller;
    const rem = pixelsPerRem();
    const room = track.height - track.head;
    const top = track.placeAt(scrollTop + rem / 2);
    const isGallery = top.chunk >= edition.gallery;
    if (!isGallery && namedAt !== undefined && Math.abs(scrollTop - namedAt) < room) return;
    let [first, last] = [top, track.placeAt(scrollTop + room - rem)].map((place) =>
      edition.titleAt(place)
    );
    if (!inView.length) first = last = track.chunkNear(track.middle)?.headword ?? '';
    const gallery = edition.index[edition.gallery]?.headword;
    const title = isGallery ? gallery : (edition.title ?? '');
    if (last === first || last === gallery) last = '';
    if (first === title || edition.title) first = '';
    if (edition.title) last = '';
    const [header] = track.smooth.children;
    header.toggleAttribute('data-gallery', isGallery);
    for (const [i, word] of [first, title, last].entries())
      changeWord(header.children[i], word, scrollTop >= (namedAt ?? 0));
    track.namedAt = isComplete ? scrollTop : undefined;
  }

  /** Whether the reader has gone too far from the known pages to lay out those between. */
  private isFar(): boolean {
    const { middle, tops, total, height, startsAtFirst, endsAtLast } = this.track;
    const walk = LONGEST_WALK * height;
    return (
      middle > tops[tops.length - 1] + walk ||
      middle < tops[0] - walk ||
      (this.guessed &&
        ((middle < walk && !startsAtFirst) || (middle >= total - walk && !endsAtLast)))
    );
  }

  /**
   * Starts a page far from the known ones with an entry about as far into the dictionary. Near the
   * first page or the last, the pages are counted from there.
   */
  private land(): boolean {
    const { track } = this;
    const { middle, height } = track;
    const { index, chunks, charactersBefore, gallery } = track.edition;
    const walk = LONGEST_WALK * height;
    const isLast = middle >= track.total - walk;
    if (isLast || middle < walk) {
      track.startFrom(isLast ? cursorAt(index.length) : track.first, isLast ? track.total : 0);
      return true;
    }
    const character = track.guess(middle);
    const chunk = Math.min(lastAtOrBefore(charactersBefore, character), index.length - 1);
    if (!this.has(chunk)) return false;
    const text = chunks[chunk];
    if (!text) return false;
    const share = (character - charactersBefore[chunk]) / index[chunk].characters;
    const entry = chunk < gallery ? lastAtOrBefore(text.entries, share * text.words.length) : 0;
    track.startFrom(
      cursorAt(chunk, text.entries[entry]),
      track.isSmooth(chunk) ? track.scroller.scrollTop : Math.floor(middle / height) * height
    );
    this.guessed = true;
    return true;
  }

  private scroll(scrolling: boolean): void {
    this.scrolling = scrolling && this.track.scroller.scrollTop !== this.track.placed;
    this.schedule();
  }

  private schedule(): void {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  /** Lays out what is in view, or else the page that the reader needs next, one for each frame. */
  private draw(): void {
    const { track } = this;
    if (!track.starts.length) return;
    let next = track.nearest();
    const isInView = () => next && next.distance < track.height / 2 - 1;
    if (!this.scrolling && !isInView()) {
      this.guessed = false;
      track.number();
      this.onStop();
    } else this.onPass(track.chunkNear(track.middle)?.first ?? '');
    const isLost = this.isFar() && !this.land();
    track.tidy();
    if (isLost) {
      this.nameSmooth(false);
      return;
    }
    next = track.nearest();
    let isDrawn = false;
    while (next && (isInView() || (!isDrawn && !this.settling)) && this.layOut(next.index)) {
      isDrawn = true;
      next = track.nearest();
    }
    this.arrive();
    this.nameSmooth(!isInView());
    if (isDrawn) this.schedule();
    else if (!next) {
      const [{ chunk }] = track.starts;
      const { chunk: last } = track.starts[track.starts.length - 1];
      if (this.has(Math.max(0, chunk - 1)))
        this.has(Math.min(track.edition.index.length, last + 1));
    }
  }
}
