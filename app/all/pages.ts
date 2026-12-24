import { filingKey, type ChunkSummary } from './format';
import {
  CAPTION_SIZE,
  FONT_SIZE,
  layOutPage,
  pageGrid,
  type Cursor,
  type Grid,
} from './layout-page';
import { Typesetter, type Chunk } from './text';

function lastAtOrBefore(sorted: ReadonlyArray<number>, value: number): number {
  const after = sorted.findIndex((item) => item > value);
  return (after < 0 ? sorted.length : after) - 1;
}

/** Shows the dictionary as pages the size of the window, starting with the word in the address. */
export class Pages {
  private captions: Typesetter;
  private typesetter: Typesetter;
  private grid: Grid;
  private chunks: Array<Chunk | undefined> = [];
  private loading = new Map<number, Promise<void>>();
  private start: Cursor = { chunk: 0, token: 0, offset: 0, waiting: [] };
  private next = this.start;
  private visits = 0;
  private stopped = new AbortController();
  private resizing: ResizeObserver;

  constructor(
    private scroller: HTMLElement,
    private index: ReadonlyArray<ChunkSummary>
  ) {
    const { fontFamily } = getComputedStyle(scroller);
    this.captions = new Typesetter(fontFamily, CAPTION_SIZE);
    this.typesetter = new Typesetter(fontFamily, FONT_SIZE, this.captions);
    this.grid = this.measureGrid();
    const { signal } = this.stopped;
    scroller.addEventListener('scroll', () => void this.fill(), { signal, passive: true });
    addEventListener('hashchange', () => void this.openHash(), { signal });
    this.resizing = new ResizeObserver(() => {
      this.grid = this.measureGrid();
      this.show(this.start);
    });
    void this.openHash().then(() => this.resizing.observe(scroller));
  }

  destroy(): void {
    this.stopped.abort();
    this.resizing.disconnect();
    this.scroller.replaceChildren();
  }

  private measureGrid(): Grid {
    return pageGrid(this.scroller.clientWidth, this.scroller.clientHeight);
  }

  private load(chunk: number): Promise<void> {
    const known = this.loading.get(chunk);
    if (known || chunk >= this.index.length) return known ?? Promise.resolve();
    const loading = fetch(`/all/text/${chunk}`, { signal: this.stopped.signal })
      .then((response) => response.text())
      .then((text) => {
        this.chunks[chunk] = this.typesetter.read(text);
      });
    this.loading.set(chunk, loading);
    return loading;
  }

  private async openHash(): Promise<void> {
    const slug = decodeURIComponent(location.hash.slice(1));
    const key = filingKey(slug);
    const visit = ++this.visits;
    const after = this.index.findIndex(({ first }) => first > key);
    const chunk = Math.max(0, (after < 0 ? this.index.length : after) - 1);
    await this.load(chunk);
    const text = this.chunks[chunk];
    if (!text || visit !== this.visits) return;
    let entry = text.slugs.indexOf(slug);
    if (entry < 0) entry = text.slugs.findIndex((other) => filingKey(other) >= key);
    if (entry < 0) entry = text.slugs.length - 1;
    this.show({ chunk, token: text.entries[entry], offset: 0, waiting: [] });
  }

  private show(start: Cursor): void {
    this.start = this.next = start;
    this.scroller.replaceChildren();
    this.scroller.scrollTop = 0;
    void this.fill();
  }

  /** Adds pages until two follow the one in view. */
  private async fill(): Promise<void> {
    const { scroller, grid } = this;
    const start = this.start;
    while (
      scroller.childElementCount * grid.height < scroller.scrollTop + 3 * grid.height &&
      this.next.chunk < this.index.length
    ) {
      const { chunk } = this.next;
      if (!this.chunks[chunk] || (!this.chunks[chunk + 1] && chunk + 1 < this.index.length)) {
        await Promise.all([this.load(chunk), this.load(chunk + 1)]);
        if (start !== this.start || this.stopped.signal.aborted) return;
        continue;
      }
      scroller.append(this.pageElement(this.next));
    }
  }

  private pageElement(cursor: Cursor): HTMLElement {
    const { grid } = this;
    const { columns, next } = layOutPage(this.chunks, cursor, grid, this.typesetter, this.captions);
    this.next = next;
    const element = document.createElement('section');
    element.style.cssText = `height:${grid.height}px;--line-height:${grid.lineHeight}px;--columns:${grid.columns};--column-width:${grid.columnWidth}px`;
    element.innerHTML = `<header><span>${this.wordAt(cursor)}</span><span>${this.wordAt(next, -1)}</span></header><div>${columns.map((column) => `<div>${column}</div>`).join('')}</div>`;
    return element;
  }

  /** The entry that a place in the text belongs to. */
  private wordAt({ chunk, token }: Cursor, offset = 0): string {
    const before = token + offset < 0;
    const text = this.chunks[before ? chunk - 1 : chunk];
    if (!text) return '';
    const entry = before ? text.slugs.length - 1 : lastAtOrBefore(text.entries, token + offset);
    return text.slugs[entry].replace(/_/g, ' ');
  }
}
