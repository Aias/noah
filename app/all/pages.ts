import { filingKey, type ChunkSummary } from './format';
import { Typesetter, type Chunk, type Lines } from './text';

const FONT_SIZE = 13;
const LINE_HEIGHT = 16;
const MIN_COLUMN = 288;
const COLUMN_GAP = 20;
const MARGIN = 16;
const HEAD = 24;
const LOADS_AT_ONCE = 6;
const LONGEST_TRIP = 8;

interface Place {
  chunk: number;
  token: number;
}

interface Grid {
  height: number;
  columns: number;
  rows: number;
  columnWidth: number;
  lines: number;
}

interface DrawnPage {
  element: HTMLElement;
  complete: boolean;
}

function lastAtOrBefore(sorted: ArrayLike<number>, value: number, length = sorted.length): number {
  let low = 0;
  let high = length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sorted[middle] <= value) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

/**
 * Shows the whole dictionary as pages the size of the window. Pages are counted from the anchor,
 * the word the reader last opened, so only the text around it has to be loaded and laid out.
 */
export class Pages {
  private typesetter: Typesetter;
  private grid: Grid;
  private chunks: Array<Chunk | undefined> = [];
  private lines: Array<Lines | undefined> = [];
  private loading = new Map<number, Promise<void>>();
  /** Lines for each character in a column one pixel wide, from the text loaded so far. */
  private density = 6.5;
  private anchor: Place = { chunk: 0, token: 0 };
  private anchorPage = 0;
  /** The word that pages count from after a resize. */
  private place: Place = this.anchor;
  private drawn = new Map<number, DrawnPage>();
  private track = document.createElement('div');
  private trip: Animation | null = null;
  private visits = 0;
  private frame = 0;
  private stopped = new AbortController();
  private resizing: ResizeObserver;

  constructor(
    private scroller: HTMLElement,
    private index: ReadonlyArray<ChunkSummary>
  ) {
    this.typesetter = new Typesetter(getComputedStyle(scroller).fontFamily, FONT_SIZE);
    this.grid = this.measureGrid();
    this.track.className = 'relative';
    scroller.append(this.track);
    const { signal } = this.stopped;
    scroller.addEventListener('scroll', () => this.scheduleDraw(), { signal, passive: true });
    scroller.addEventListener('scrollend', () => this.arrive(), { signal });
    addEventListener('hashchange', () => void this.openHash(true), { signal });
    this.resizing = new ResizeObserver(() => this.resize());
    this.resizing.observe(scroller);
    void this.openHash(false).then(() => this.loadRest());
  }

  destroy(): void {
    this.stopped.abort();
    this.resizing.disconnect();
    this.trip?.cancel();
    cancelAnimationFrame(this.frame);
    this.track.remove();
  }

  // ─── Text ──────────────────────────────────────────────

  private load(chunk: number): Promise<void> {
    const known = this.loading.get(chunk);
    if (known) return known;
    const { signal } = this.stopped;
    const loading = fetch(`/all/text/${chunk}`, { signal })
      .then((response) => response.text())
      .then((text) => {
        this.chunks[chunk] = this.typesetter.read(text);
        this.layOut(chunk);
        for (const [page, { complete, element }] of this.drawn)
          if (!complete) {
            element.remove();
            this.drawn.delete(page);
          }
        this.scheduleDraw();
      })
      .catch((error: unknown) => {
        this.loading.delete(chunk);
        if (!signal.aborted) throw error;
      });
    this.loading.set(chunk, loading);
    return loading;
  }

  private async loadRest(): Promise<void> {
    const waiting = this.index
      .map((_, chunk) => chunk)
      .sort((a, b) => Math.abs(a - this.anchor.chunk) - Math.abs(b - this.anchor.chunk));
    const next = async () => {
      for (let chunk = waiting.shift(); chunk !== undefined; chunk = waiting.shift()) {
        if (this.stopped.signal.aborted) return;
        await this.load(chunk);
      }
    };
    await Promise.all(Array.from({ length: LOADS_AT_ONCE }, next));
    this.arrive();
  }

  private layOut(chunk: number): Lines | undefined {
    const text = this.chunks[chunk];
    if (text) this.lines[chunk] ??= this.typesetter.break(text, this.grid.columnWidth);
    return this.lines[chunk];
  }

  private estimateDensity(): void {
    let lines = 0;
    let characters = 0;
    this.lines.forEach((laidOut, chunk) => {
      if (!laidOut) return;
      lines += laidOut.count;
      characters += this.index[chunk].characters;
    });
    if (characters) this.density = (lines * this.grid.columnWidth) / characters;
  }

  private lineCount(chunk: number): number {
    return (
      this.lines[chunk]?.count ??
      (this.index[chunk].characters * this.density) / this.grid.columnWidth
    );
  }

  private linesBefore({ chunk, token }: Place): number {
    let lines = 0;
    for (let i = 0; i < chunk; i++) lines += this.lineCount(i);
    return lines + this.lineOf({ chunk, token });
  }

  private lineOf({ chunk, token }: Place): number {
    const lines = this.lines[chunk];
    return lines ? lastAtOrBefore(lines.starts, token) : 0;
  }

  // ─── Pages ─────────────────────────────────────────────

  private measureGrid(): Grid {
    const height = this.scroller.clientHeight;
    const width = this.scroller.clientWidth - 2 * MARGIN;
    const columns = Math.max(1, Math.floor((width + COLUMN_GAP) / (MIN_COLUMN + COLUMN_GAP)));
    const rows = Math.max(1, Math.floor((height - HEAD - MARGIN) / LINE_HEIGHT));
    const columnWidth = (width - (columns - 1) * COLUMN_GAP) / columns;
    return { height, columns, rows, columnWidth, lines: columns * rows };
  }

  private get currentPage(): number {
    return Math.round(this.scroller.scrollTop / this.grid.height);
  }

  /** Chunk and line where a page starts, counted from the anchor through loaded text. */
  private pageStart(page: number): { chunk: number; line: number } | { missing: number } | null {
    let { chunk } = this.anchor;
    let line = this.lineOf(this.anchor) + (page - this.anchorPage) * this.grid.lines;
    for (;;) {
      const lines = this.layOut(chunk);
      if (!lines) return { missing: chunk };
      if (line < 0) {
        if (chunk === 0) return line > -this.grid.lines ? { chunk, line } : null;
        const previous = this.layOut(--chunk);
        if (!previous) return { missing: chunk };
        line += previous.count;
      } else if (line >= lines.count) {
        line -= lines.count;
        if (++chunk === this.index.length) return null;
      } else return { chunk, line };
    }
  }

  /** Where a line number of the whole dictionary falls, by the current estimate. */
  private estimatePlace(line: number): { chunk: number; share: number } {
    let before = 0;
    for (let chunk = 0; chunk < this.index.length; chunk++) {
      const count = this.lineCount(chunk);
      if (line < before + count) return { chunk, share: Math.max(0, (line - before) / count) };
      before += count;
    }
    return { chunk: this.index.length - 1, share: 1 };
  }

  private entryNear(chunk: Chunk, share: number): number {
    const token = Math.floor(share * chunk.tokens.length);
    return chunk.entries[Math.max(0, lastAtOrBefore(chunk.entries, token))];
  }

  private html(start: { chunk: number; line: number }): { html: string; complete: boolean } {
    const { columns, rows, lines: total } = this.grid;
    let { chunk, line } = start;
    const html: string[] = [];
    let first = '';
    let last = '';
    let left = total + Math.min(0, line);
    line = Math.max(0, line);
    while (left > 0 && chunk < this.index.length) {
      const text = this.chunks[chunk];
      const lines = this.layOut(chunk);
      if (!text || !lines) {
        void this.load(chunk);
        break;
      }
      const end = Math.min(lines.count, line + left);
      const slugAt = (at: number) =>
        text.slugs[lastAtOrBefore(text.entries, lines.starts[at])].replace(/_/g, ' ');
      first ||= slugAt(line);
      last = slugAt(end - 1);
      left -= end - line;
      for (; line < end; line++) {
        const next = line + 1 < lines.count ? lines.starts[line + 1] : text.tokens.length;
        html.push(this.typesetter.lineHtml(text, lines.starts[line], next));
      }
      chunk++;
      line = 0;
    }
    const body = Array.from(
      { length: columns },
      (_, column) => `<div>${html.slice(column * rows, (column + 1) * rows).join('')}</div>`
    ).join('');
    return {
      html: `${this.headHtml(first, last)}<div>${body}</div>`,
      complete: left <= 0 || chunk === this.index.length,
    };
  }

  private headHtml(first: string, last: string): string {
    return `<header><span>${first}</span><span>${last}</span></header>`;
  }

  private pageElement(html: string, top: number): HTMLElement {
    const { height, columns, columnWidth } = this.grid;
    const element = document.createElement('section');
    element.style.cssText = `top:${top}px;height:${height}px;--columns:${columns};--column-width:${columnWidth}px`;
    element.innerHTML = html;
    return element;
  }

  private scheduleDraw(): void {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  private draw(): void {
    const { height } = this.grid;
    const page = this.scroller.scrollTop / height;
    const current = this.currentPage;
    const start = this.pageStart(current);
    if (start && 'missing' in start) this.moveAnchor(current);
    const from = Math.floor(page) - 1;
    const to = Math.ceil(page) + 1;
    for (const [number, { element }] of this.drawn)
      if (number < from || number > to) {
        element.remove();
        this.drawn.delete(number);
      }
    for (let number = Math.max(0, from); number <= to; number++) {
      if (this.drawn.has(number)) continue;
      const place = this.pageStart(number);
      if (!place) continue;
      const { html, complete } =
        'missing' in place ? { html: this.unreadHtml(number), complete: false } : this.html(place);
      if ('missing' in place && number !== current) void this.load(place.missing);
      const element = this.pageElement(html, number * height);
      this.track.append(element);
      this.drawn.set(number, { element, complete });
    }
  }

  private unreadHtml(page: number): string {
    const line = this.linesBefore(this.anchor) + (page - this.anchorPage) * this.grid.lines;
    return this.headHtml(this.index[this.estimatePlace(line).chunk].headword.toLowerCase(), '');
  }

  /** After a jump past text that is not loaded, counts pages from a word near the new position. */
  private moveAnchor(page: number): void {
    const line = this.linesBefore(this.anchor) + (page - this.anchorPage) * this.grid.lines;
    const { chunk, share } = this.estimatePlace(line);
    const text = this.chunks[chunk];
    if (!text) {
      void this.load(chunk);
      return;
    }
    this.anchor = { chunk, token: this.entryNear(text, share) };
    this.anchorPage = page;
    this.clear();
  }

  private clear(): void {
    this.drawn.clear();
    this.track.replaceChildren();
  }

  /** Corrects the scroll height and position to the lines counted so far. The page stays in view. */
  private settle(): void {
    this.estimateDensity();
    const { height, lines } = this.grid;
    const before = this.linesBefore(this.anchor);
    const page = Math.ceil(before / lines - 1e-6);
    let after = -before;
    for (let chunk = 0; chunk < this.index.length; chunk++) after += this.lineCount(chunk);
    const trackHeight = (page + Math.ceil(after / lines - 1e-6)) * height;
    const shift = page - this.anchorPage;
    if (shift) {
      const top = this.scroller.scrollTop + shift * height;
      this.anchorPage = page;
      const moved = [...this.drawn];
      this.drawn.clear();
      for (const [number, drawn] of moved) {
        drawn.element.style.top = `${(number + shift) * height}px`;
        this.drawn.set(number + shift, drawn);
      }
      this.track.style.height = `${Math.max(trackHeight, top + height)}px`;
      this.scroller.scrollTop = top;
    }
    this.track.style.height = `${trackHeight}px`;
  }

  // ─── Moving ────────────────────────────────────────────

  /** First word that starts on the current page, or the place in the entry that fills it. */
  private wordOnPage(): { place: Place; slug: string } | null {
    const start = this.pageStart(this.currentPage);
    if (!start || 'missing' in start) return null;
    let { chunk } = start;
    let line = Math.max(0, start.line);
    let left = this.grid.lines;
    const text = this.chunks[chunk];
    const lines = this.lines[chunk];
    if (!text || !lines) return null;
    const token = lines.starts[line];
    const containing = lastAtOrBefore(text.entries, token);
    const inside = { place: { chunk, token }, slug: text.slugs[containing] };
    if (text.entries[containing] === token) return inside;
    for (;;) {
      const here = this.chunks[chunk];
      const laidOut = this.lines[chunk];
      if (!here || !laidOut) return inside;
      const entry = lastAtOrBefore(here.entries, laidOut.starts[line] - 1) + 1;
      if (entry < here.entries.length) {
        const place = { chunk, token: here.entries[entry] };
        return this.lineOf(place) - line < left ? { place, slug: here.slugs[entry] } : inside;
      }
      left -= laidOut.count - line;
      if (left <= 0) return inside;
      chunk++;
      line = 0;
    }
  }

  private arrive(): void {
    this.settle();
    const word = this.wordOnPage();
    if (!word) return;
    this.place = word.place;
    const hash = `#${encodeURIComponent(word.slug)}`;
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
  }

  private resize(): void {
    const grid = this.measureGrid();
    if (grid.height === this.grid.height && grid.columnWidth === this.grid.columnWidth) return;
    this.trip?.cancel();
    this.grid = grid;
    this.lines = [];
    this.show(this.place);
  }

  /** Redraws with a word first on the page. */
  private show(place: Place): void {
    this.anchor = this.place = place;
    this.clear();
    this.chunks.forEach((_, chunk) => this.layOut(chunk));
    this.settle();
    this.scroller.scrollTop = this.anchorPage * this.grid.height;
    this.draw();
  }

  private async openHash(travel: boolean): Promise<void> {
    const slug = decodeURIComponent(location.hash.slice(1));
    const key = filingKey(slug);
    const visit = ++this.visits;
    const after = this.index.findIndex(({ first }) => first > key);
    const chunk = Math.max(0, (after < 0 ? this.index.length : after) - 1);
    if (chunk + 1 < this.index.length) void this.load(chunk + 1);
    await this.load(chunk);
    const text = this.chunks[chunk];
    if (!text || visit !== this.visits) return;
    let entry = text.slugs.indexOf(slug);
    if (entry < 0) entry = text.slugs.findIndex((other) => filingKey(other) >= key);
    if (entry < 0) entry = text.slugs.length - 1;
    const place = { chunk, token: text.entries[entry] };
    if (travel) this.travel(place);
    else this.show(place);
  }

  /** Leafs past pages sampled evenly between the current word and the next one. */
  private travel(place: Place): void {
    const { height, lines } = this.grid;
    const origin = this.scroller.scrollTop / height;
    const from = this.linesBefore(this.anchor) + (origin - this.anchorPage) * lines;
    const departure = this.drawn.get(this.currentPage)?.element.cloneNode(true);
    this.show(place);
    if (!departure || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const distance = this.linesBefore(place) - from;
    const stops = Math.min(LONGEST_TRIP, Math.floor(Math.log2(Math.abs(distance) / lines + 1)));
    const between: string[] = [];
    for (let stop = 1; stop <= stops; stop++) {
      const { chunk, share } = this.estimatePlace(from + (distance * stop) / (stops + 1));
      const text = this.chunks[chunk];
      if (text) {
        const line = this.lineOf({ chunk, token: this.entryNear(text, share) });
        between.push(this.html({ chunk, line }).html);
      }
    }
    const direction = Math.sign(distance) || 1;
    const strip = document.createElement('div');
    strip.className = 'trip';
    if (departure instanceof HTMLElement) departure.style.top = '0';
    strip.append(
      departure,
      ...between.map((html, i) => this.pageElement(html, direction * (i + 1) * height)),
      this.pageElement(
        this.drawn.get(this.anchorPage)?.element.innerHTML ?? '',
        direction * (between.length + 1) * height
      )
    );
    this.trip?.cancel();
    this.scroller.after(strip);
    const trip = strip.animate(
      { transform: ['none', `translateY(${-direction * (between.length + 1) * height}px)`] },
      { duration: 350 + 60 * between.length, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' }
    );
    trip.onfinish = trip.oncancel = () => strip.remove();
    this.trip = trip;
  }
}
