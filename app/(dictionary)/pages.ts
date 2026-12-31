import { BOOKMARKS, bookmarkNear, isBookmark, markBookmarks } from './bookmarks';
import { startsEntry } from './chunk';
import { Edition } from './edition';
import { findPage, startAt, type Page } from './find-page';
import { chunkFor, hrefOf, type ChunkSummary, type DictionaryChunk } from './format';
import type { FoundMatch } from './found-marks';
import { cursorAt, isBefore, isSamePlace, lastAtOrBefore, type Placed } from './place';
import { noteHtml, plateHtml } from './plates';
import { Track } from './track';
import { dictionaryTypesetter } from './typesetter';
import { View } from './view';
import { getWordAtPoint, lookupWord } from './words';

/** Milliseconds that the pointer stays on a word before its page is laid out. */
const REST = 50;

/** A word and the line that it stands on. */
interface Hovered {
  word: string;
  line: Element;
}

function lineOf(target: EventTarget | null): Element | undefined {
  const line = target instanceof Element && target.closest('.dictionary .columns > div > div > *');
  return line || undefined;
}

const thesaurusIn = (index: ReadonlyArray<DictionaryChunk>): ChunkSummary[] =>
  index.map((chunk) => ({ ...chunk, ...chunk.thesaurus }));

/**
 * Shows the dictionary as pages the size of the window. The word in the address starts a page, and
 * the others are laid out from there in both directions as the reader scrolls. The track that they
 * stand on is about as tall as the whole dictionary. A text in a single column, and the gallery,
 * scroll smoothly instead, in stretches as tall as their text.
 */
export class Pages {
  private bookOf: (index: ReadonlyArray<ChunkSummary>) => Edition;
  private dictionary: Edition;
  private thesaurus: Edition;
  private view: View;
  /** The page in view for each entry of the browser's history. */
  private visited = new Map<string, Page>();
  private entry = '';
  private visits = 0;
  private opening: Promise<void>;
  /** The line that the reader clicked. */
  private clicked?: Element;
  /** The book to open the next word in, and the match in its entry, if the reader chose it in a search. */
  private searched?: { book: Edition; match?: FoundMatch };
  private hovered?: Hovered;
  private resting = 0;
  /** The page for the word under the pointer. */
  private prepared?: { slug: string; line: Element; page: Promise<Page> };
  private stopped = new AbortController();
  private resizing: ResizeObserver;
  /** An element one rem wide, whose size changes with the reader's font size. */
  private rem = document.createElement('div');

  constructor(
    scroller: HTMLElement,
    contentsHtml: string,
    index: ReadonlyArray<DictionaryChunk>,
    /** Hears the id of the headword or section in view, or one from about there until its text is known. */
    private onMove: (
      id: string,
      isThesaurus: boolean,
      isBookmarks: boolean,
      /** The address of the author or label whose meanings are in view. */
      selection?: string
    ) => void
  ) {
    const { signal } = this.stopped;
    const typesetter = dictionaryTypesetter(getComputedStyle(scroller).fontFamily);
    this.bookOf = (index) => new Edition(index, typesetter, signal);
    this.dictionary = this.bookOf(index);
    this.thesaurus = this.bookOf(thesaurusIn(index));
    const track = new Track(scroller, this.dictionary, typesetter, contentsHtml);
    this.view = new View(
      track,
      signal,
      () => this.updateAddress(),
      (id) => this.report(id)
    );
    scroller.addEventListener('pointermove', (event) => this.hover(event), { signal });
    addEventListener('click', ({ target }) => (this.clicked = lineOf(target)), { signal });
    addEventListener('storage', () => markBookmarks(track.element), { signal });
    addEventListener('popstate', () => void (this.opening = this.open()), { signal });
    this.resizing = new ResizeObserver(() => {
      if (track.measure()) this.view.show();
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
    clearTimeout(this.resting);
    this.rem.remove();
    this.view.destroy();
  }

  private get edition(): Edition {
    return this.view.track.edition;
  }

  /** The whole book that the next word opens in. */
  private get book(): Edition {
    const { edition } = this;
    return edition.whole ?? (edition === this.thesaurus ? this.thesaurus : this.dictionary);
  }

  private report(id: string): void {
    const { address, whole } = this.edition;
    this.onMove(id, this.book === this.thesaurus, Boolean(whole), address);
  }

  /** Puts the opened word in the address, or the first word in view if it isn't there. */
  private updateAddress(): void {
    const { openedInView, view } = this;
    const { track } = view;
    const { edition, starts, tops } = track;
    const { scrollTop } = track.scroller;
    const index = Math.max(0, lastAtOrBefore(tops.slice(0, -1), scrollTop + 1));
    const headwords = track.placesInView().filter((place) => {
      const text = edition.chunks[place.chunk];
      return text && startsEntry(text, place);
    });
    const first = track.isSmooth(starts[index].chunk) ? track.placeAt(scrollTop) : starts[index];
    // The pictures of the gallery stand out of the order of their text.
    const inOrder = headwords.toSorted((a, b) => (isBefore(a, b) ? -1 : 1));
    const place = openedInView
      ? (inOrder.findLast((headword) => !isBefore(openedInView, headword)) ?? openedInView)
      : (headwords[0] ?? first);
    view.place = cursorAt(place.chunk, place.word, place.offset);
    const id = edition.headwordAt(place);
    let address = id;
    if (edition.address) address = edition.address;
    else if (edition.whole) address = BOOKMARKS + id;
    if (decodeURIComponent(location.hash.slice(1)) !== address)
      history.replaceState(history.state, '', address ? hrefOf(address) : '/');
    this.visited.set(this.entry, {
      edition,
      start: starts[index],
      offset: scrollTop - tops[index],
      place: view.place,
      opened: view.opened,
    });
    this.report(id);
  }

  /** The headword or the meaning that is marked, if the reader sees it. */
  private get openedInView(): Placed | undefined {
    const { opened, track } = this.view;
    return opened && track.placesInView().find((place) => isSamePlace(place, opened));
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
    const { view } = this;
    const { word, line } = hovered;
    const slug = word.startsWith('#') ? decodeURIComponent(word.slice(1)) : await lookupWord(word);
    if (!slug || this.hovered !== hovered || view.scrolling || !view.track.starts.length) return;
    if (this.prepared?.slug === slug && this.prepared.line === line) return;
    const page = findPage(this.among(slug), this.book, view.track, line);
    this.prepared = { slug, line, page };
    await page.catch(() => (this.prepared = undefined));
  }

  /** The address of a word, which stays among the bookmarks in view if it is one of them. */
  private among(slug: string): string {
    return this.edition.whole && isBookmark(slug) ? BOOKMARKS + slug : slug;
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
    const { clicked, prepared, view } = this;
    const { book, match } = this.searched ?? { book: this.book };
    const slug = decodeURIComponent(location.hash.slice(1));
    const id = this.among(slug);
    this.clicked = this.prepared = this.searched = undefined;
    view.leave();
    if (visited) {
      view.show(visited);
      return;
    }
    const isPrepared = prepared?.slug === slug && prepared.line === clicked;
    if (!isPrepared) await Promise.all(view.hiding.map(({ ready }) => ready));
    const page = await (
      isPrepared ? prepared.page : findPage(id, book, view.track, clicked, match)
    ).catch(() => undefined);
    if (entry === this.entry) view.show(page);
  }

  /** Shows the word in view again in the text that other files contain. */
  changeText(index: ReadonlyArray<DictionaryChunk>): void {
    const { book, thesaurus, edition } = this;
    this.dictionary = this.bookOf(index);
    this.thesaurus = this.bookOf(thesaurusIn(index));
    this.visited.clear();
    this.prepared = undefined;
    this.reopen(book === thesaurus ? this.thesaurus : this.dictionary, Boolean(edition.whole));
  }

  /** Shows the word in view again in another book. */
  private reopen(book: Edition, isAmongBookmarks: boolean): void {
    this.opening = this.opening.then(async () => {
      const { entry, edition, view } = this;
      const { opened, place } = view;
      const headword = edition.headwordAt(place);
      const id = opened && edition.headwordAt(opened) === headword ? opened.id : headword;
      view.leave();
      const address = edition.address ?? (isAmongBookmarks ? BOOKMARKS + id : id);
      const page = await findPage(address, book, view.track).catch(() => undefined);
      if (entry === this.entry) view.show(page);
    });
  }

  /** Opens any one of the headwords that the pages contain, or of the pictures if the gallery is in view. */
  openRandom(): void {
    this.opening = this.opening.then(async () => {
      const { entry, edition, view } = this;
      const isPicture = view.place.chunk >= edition.gallery;
      const place = await edition.randomPlace(isPicture).catch(() => undefined);
      if (!place || entry !== this.entry) return;
      view.leave();
      // The address changes once the page is in view, except among the words of an author or a label.
      history.pushState(null, '', location.href);
      this.entry = navigation.currentEntry?.key ?? '';
      const opened = { ...place, id: edition.headwordAt(place) };
      view.show({ edition, place, opened, ...startAt(place, edition, view.track.grid) });
    });
  }

  /** Marks the headword beside a bookmark. */
  select({ value, parentElement }: HTMLButtonElement): void {
    const [chunk, word] = (parentElement?.dataset.start ?? '').split('-').map(Number);
    this.view.select({ ...cursorAt(chunk, word), id: value });
  }

  /** Shows the thesaurus or the dictionary, open at the same word. */
  showThesaurus(isShown: boolean): void {
    if (this.edition.address) {
      // Back returns to the author or the label.
      this.openNextIn(true);
      location.assign(hrefOf(this.edition.headwordAt(this.view.place)));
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
    const { edition, book } = this;
    const { start } = dataset;
    if (start) {
      const [chunk, word] = start.split('-').map(Number);
      const text = edition.chunks[chunk];
      return text ? noteHtml(text, word) : '';
    }
    const slug = decodeURIComponent(hash.slice(1));
    const chunk = chunkFor(slug, book.index);
    await book.load(chunk);
    const text = book.chunks[chunk];
    return text ? plateHtml(text, slug) : '';
  }

  /** Makes the next word open in the thesaurus or in the dictionary, perhaps at a match in its entry. */
  openNextIn(isThesaurus: boolean, match?: FoundMatch): void {
    this.searched = { book: isThesaurus ? this.thesaurus : this.dictionary, match };
  }
}
