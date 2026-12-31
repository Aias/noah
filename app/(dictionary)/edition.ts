import { readBookmarks } from './bookmarks';
import { headwordAt, type Chunk } from './chunk';
import { CONTENTS } from './contents';
import {
  AUTHORS,
  chunkFor,
  ENTRY,
  filingKey,
  headwordId,
  isInGallery,
  isSection,
  LABELS,
  SIGN,
  type ChunkSummary,
} from './format';
import { cursorAt, lastAtOrBefore, type Cursor, type Place } from './place';
import { isPurist, readAuthors, readLabels } from './purist';
import type { Typesetter } from './typesetter';

const ENTRY_TEXT = new RegExp(`${ENTRY}([^${ENTRY}]*)${ENTRY}([^${ENTRY}]*)`, 'g');

const randomBelow = (count: number) => Math.floor(Math.random() * count);

/** What an edition contains, if it is not a whole book. */
interface Selection {
  /** What stands over every page. */
  title?: string;
  /** The address, such as "/authors/john_dryden", if it contains only the meanings of one author or label. */
  address?: string;
  /** The book that the reader's bookmarks were taken from, if it contains only those. */
  whole?: Edition;
}

/** The sections and entries of a book, in chunks that load as the reader comes to them. */
export class Edition {
  /** Characters before each chunk, and in all of them at the end of the text and after it. */
  readonly charactersBefore = [0];
  /** The first chunk of the gallery, or a place after the end of the text if there is none. */
  readonly gallery: number;
  readonly title?: string;
  readonly address?: string;
  readonly whole?: Edition;
  private loading = new Map<number, Promise<void>>();

  constructor(
    readonly index: ReadonlyArray<ChunkSummary>,
    private typesetter: Typesetter,
    /** Stops the chunks that are loading. */
    private signal: AbortSignal,
    { title, address, whole }: Selection = {},
    readonly chunks: Array<Chunk | undefined> = []
  ) {
    for (const [i, { characters }] of index.entries())
      this.charactersBefore.push(this.charactersBefore[i] + characters);
    this.charactersBefore.push(this.characters);
    const gallery = index.findIndex(({ first }) => isInGallery(first));
    this.gallery = gallery < 0 ? index.length + 1 : gallery;
    this.title = title;
    this.address = address;
    this.whole = whole;
  }

  get characters(): number {
    return this.charactersBefore[this.index.length];
  }

  get isLoading(): boolean {
    return this.loading.size > 0;
  }

  load(chunk: number): Promise<void> {
    const { chunks, loading } = this;
    if (chunks[chunk]) return Promise.resolve();
    const known = loading.get(chunk);
    if (known) return known;
    const text = this.textOf(chunk)
      .then((text) => void (chunks[chunk] = this.typesetter.read(text)))
      .finally(() => loading.delete(chunk));
    loading.set(chunk, text);
    return text;
  }

  /** The text of a chunk, once the browser has the typefaces to measure it. */
  private async textOf(chunk: number): Promise<string> {
    const { index, chunks, signal } = this;
    const loaded = chunks[chunk];
    if (loaded) return loaded.text;
    const response = await fetch(`/text/${index[chunk].file}`, { signal });
    // The files of an older version are gone once a newer one is published.
    if (response.status === 404) location.reload();
    if (!response.ok) throw new Error(`Text ${chunk} did not load`);
    const text = await response.text();
    // A type sample is measured in its own typeface, which loads only here.
    if (text.includes(`${SIGN}<`))
      await Promise.allSettled(Array.from(document.fonts, (font) => font.load()));
    return text;
  }

  /** The slug of the entry or section that a place in the text belongs to. */
  private slugAt({ chunk, word }: Place, offset = 0): string {
    if (chunk < 0) return word ? CONTENTS : '';
    const before = word + offset < 0 || chunk === this.index.length;
    const text = this.chunks[before ? chunk - 1 : chunk];
    if (!text) return '';
    const entry = before ? text.slugs.length - 1 : lastAtOrBefore(text.entries, word + offset);
    return text.slugs[entry];
  }

  /** What stands over a page for a place on it. */
  titleAt(place: Place, offset = 0): string {
    const slug = this.slugAt(place, offset);
    if (slug === CONTENTS) return 'Contents';
    return isSection(slug)
      ? this.index[chunkFor(slug, this.index)].headword
      : slug.replace(/_/g, ' ');
  }

  /** The id of the headword or section that a place in the book belongs to. */
  headwordAt(place: Place): string {
    const text = this.chunks[place.chunk];
    return text ? headwordAt(text, place.word) : this.slugAt(place);
  }

  /** Where any one of the headwords stands, or of the pictures in the gallery. */
  async randomPlace(isPicture: boolean): Promise<Cursor> {
    const { index, chunks, charactersBefore, gallery, whole } = this;
    const first = isPicture ? gallery + 1 : index.findIndex(({ first }) => !isSection(first));
    const start = charactersBefore[first];
    const end = isPicture ? this.characters : charactersBefore[gallery];
    // The longer a chunk, the more headwords it has, except that each bookmark has its own.
    const chunk = whole
      ? randomBelow(index.length)
      : lastAtOrBefore(charactersBefore, start + Math.random() * (end - start));
    await this.load(chunk);
    // The first entry of a subject in the gallery is its name.
    const entries = chunks[chunk]?.headwords.slice(isPicture ? 1 : 0) ?? [];
    const words = entries.flatMap((starts) => starts.filter((word, i) => word < starts[i + 1]));
    return cursorAt(chunk, words[randomBelow(words.length)]);
  }

  /** Characters before a place. */
  characterAt({ chunk, word }: Place): number {
    if (chunk < 0) return 0;
    const text = this.chunks[chunk];
    const share = text ? word / text.words.length : 0;
    return this.charactersBefore[chunk] + (text ? share * this.index[chunk].characters : 0);
  }

  /** The meanings that quote the author or have the label at an address, or nothing if there is none. */
  async selection(address: string): Promise<Edition | undefined> {
    let list: ReadonlyArray<{ slug: string; name: string; chunks: ChunkSummary[] }> = [];
    if (address.startsWith(AUTHORS)) list = await readAuthors(isPurist());
    if (address.startsWith(LABELS)) list = await readLabels(isPurist());
    const selected = list.find(({ slug }) => address.endsWith(`/${slug}`));
    if (!selected) return undefined;
    const { name: title, chunks } = selected;
    return new Edition(chunks, this.typesetter, this.signal, { title, address });
  }

  /** The reader's bookmarks in this book, with a chunk for each entry. */
  async bookmarks(): Promise<Edition> {
    const { index, typesetter, signal } = this;
    const ids = new Set(readBookmarks().split(' '));
    const numbers = new Set(Array.from(ids, (id) => chunkFor(id.split('/')[0], index)));
    const texts = await Promise.all(
      Array.from(numbers)
        .sort((a, b) => a - b)
        .map((chunk) => this.textOf(chunk))
    );
    const entries = texts
      .flatMap((text) => Array.from(text.matchAll(ENTRY_TEXT)))
      .map(([, slug, text]) => ({
        slug,
        // An empty line keeps the place of a headword that is not a bookmark.
        lines: text
          .split('\n')
          .map((line, place) => (ids.has(headwordId(slug, place)) ? line : '')),
      }))
      .filter(({ lines }) => lines.some(Boolean))
      .map(({ slug, lines }) => ({ slug, text: ENTRY + slug + ENTRY + lines.join('\n') }));
    return new Edition(
      entries.map(({ slug, text }) => ({
        first: filingKey(slug),
        headword: slug.replace(/_/g, ' '),
        characters: text.length,
        file: '',
      })),
      typesetter,
      signal,
      { title: 'Bookmarks', whole: this },
      entries.map(({ text }) => typesetter.read(text))
    );
  }
}
