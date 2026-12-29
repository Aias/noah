import { Database } from 'bun:sqlite';
import { createHash } from 'node:crypto';
import {
  ACCENT,
  ADDED,
  ADDED_END,
  AUTHOR,
  AUTHORS,
  BOLD,
  CELL,
  COMPOUND,
  definitionsFile,
  END,
  ENTRY,
  filingKey,
  HEADING,
  LEGEND,
  headwordId,
  hrefOf,
  isSection,
  ITALIC,
  LANGUAGE,
  LINK,
  MUTED,
  NOTE,
  OVERLINE,
  PICTURE,
  QUOTATION,
  SENSE,
  SIGN,
  SMALL,
  SMALL_CAPS,
  STYLE_BASE,
  STYLE_COUNT,
  SUBSCRIPT,
  SUPERSCRIPT,
  SYLLABLE,
  SYNONYMS,
  TIE,
  tieDots,
  VERSE,
  wordPagesFile,
  type ChunkSummary,
  type DictionaryChunk,
} from '../app/(dictionary)/format';
import { escapeHtml } from '../app/(dictionary)/format';
import { groupSynonyms, wordsHtml } from '../app/(dictionary)/synonyms';
import { normalizeLookup } from '../app/lib/lookup';
import { abbreviateSpeech } from '../app/lib/part-of-speech';
import { readFrontMatter, type Block, type Section } from '../app/lib/printed-blocks';
import type {
  DictionaryEntry,
  HeaderPart,
  Homograph,
  LexicalBlock,
  Quotation,
  Synonyms,
  WordPage,
} from '../app/lib/types';
import { DATABASE_FILE } from './dictionary-source';
import { INSIDE_SENTENCE } from './entry-html';
import { Gallery, isInAppendix, withPictures } from './gallery';
import { italicizeLetters, markLanguages } from './notation';
import { entryQuotations, quotationAuthor } from './quotation-authors';
import { leadingTo, linkAuthors, quotedAuthors } from './quoted-authors';
import { scaleNotes } from './scale-notes';
import { Syllables } from './syllables';
import { buildThesaurus } from './thesaurus';
import { wordPage } from './word-page';

const CHUNK_CHARACTERS = 64_000;
/** Marks text added after 1913, beside the bits of its style. */
const LATER = STYLE_COUNT;

/** The grid of a picture made of letters, in the pixels of the other pictures. */
const GRID_COLUMN = 10.5;
const GRID_ROW = 12;

const ITALIC_CLASSES = new Set(
  'altname altnpluf ant asp au class contr cref ets etsep ex examp fam fld gen isa mark member ord part parts phylum pluf pos prod ptcl qau sig spn stype subfam subord suborder uex var varn'.split(
    ' '
  )
);
const BOLD_CLASSES = new Set(['bold', 'col', 'colf', 'universbold', 'wf']);
const SMALL_CAPS_CLASSES = new Set(['adjf', 'conjf', 'decf', 'er', 'plw', 'sc', 'singw']);
const MUTED_CLASSES = new Set(['au', 'dates', 'ety', 'fld', 'mark', 'pos', 'pr', 'rj']);
const SMALL_CLASSES = new Set(['fld', 'mark']);
const DERIVED_WORD = /^\s*<span class="wf"/;
/** The plural after a noun, which "n. pl." without a semicolon would call a plural noun. */
const PLURAL = /^(?:<[^>]*>)*pl\./;
const PART_OF_SPEECH = /class="pos"[^>]*>[^<]*<\/\w+>\s*$/;
const ENTITIES = new Map([
  ['&amp;', '&'],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&nbsp;', ' '],
]);

interface OpenTag {
  tag: string;
  style: number;
  hidden: boolean;
  isAuthor: boolean;
  isSpeech: boolean;
  /** Columns of a table that a cell takes after its own. */
  spanned: number;
}

/** The text of an entry with style switches, one line for each homograph. */
class EntryText {
  text = '';
  private style = 0;
  private inAuthor = false;
  private inNote = false;
  private inAddition = false;
  private inMarked = false;
  /** Where the last words added after 1913 end. */
  private additionEnd = 0;

  /** `base` is `LATER` for an entry that was added as a whole. */
  constructor(private base = 0) {}

  add(value: string, marked: number): void {
    const words = value.replace(/[^\S\u00A0]+/g, ' ');
    if (!words) return;
    const plain = marked & ~LATER;
    const style = this.inMarked && !this.inAuthor ? (plain & ~MUTED) | ACCENT : plain;
    const isAdded = ((marked | this.base) & LATER) > 0;
    const text = words.trimStart();
    if (text && !isAdded) this.endAddition();
    if (this.style !== style) {
      this.text += String.fromCharCode(STYLE_BASE + style);
      this.style = style;
    }
    this.text += words.slice(0, words.length - text.length);
    if (text && isAdded && !this.inAddition) {
      this.text += ADDED;
      this.inAddition = true;
    }
    this.text += text;
    if (text && isAdded) this.additionEnd = this.text.trimEnd().length;
  }

  endAddition(): void {
    if (!this.inAddition) return;
    this.text =
      this.text.slice(0, this.additionEnd) + ADDED_END + this.text.slice(this.additionEnd);
    this.inAddition = false;
  }

  mark(mark: string): void {
    if (mark === AUTHOR) this.inAuthor = !this.inAuthor;
    if (mark === NOTE || mark === END) this.inNote = mark === NOTE;
    this.text += mark;
  }

  addHtml(html: string, base: number, lineEnd = ' '): void {
    const open: OpenTag[] = [
      { tag: '', style: base, hidden: false, isAuthor: false, isSpeech: false, spanned: 0 },
    ];
    for (const match of italicizeLetters(html).matchAll(
      /<figure>.*?<\/figure>|<span class="type-[^>]*>(?:<span[^>]*>[^<]*<\/span>|<\/?(?:em|strong)[^>]*>|[^<])*<\/span>|<(\/?)([a-z0-9]+)([^>]*)>|&[a-z]+;|[^<&]+/g
    )) {
      const [token, close, tag, attributes] = match;
      const { style, hidden, isSpeech } = open[open.length - 1];
      if (token.startsWith('<figure>')) {
        this.addPicture(token);
        continue;
      }
      // The tags in a quotation may start or end outside it.
      if (tag === 'mark') {
        this.inMarked = !close;
        continue;
      }
      if (token.startsWith('<span class="type-')) this.text += SIGN + token + SIGN;
      else if (!tag) {
        const text = ENTITIES.get(token) ?? token;
        if (hidden) continue;
        const inRows = open.some(({ tag }) => tag === 'pre');
        for (const [row, line] of (inRows ? text.split('\n') : [text]).entries()) {
          if (row) this.mark(VERSE);
          this.add(isSpeech ? abbreviateSpeech(line) : line, style);
        }
      } else if (tag === 'br') {
        if (open.some(({ tag }) => /^t[dh]$/.test(tag))) this.add(' ', style);
        else this.mark(open.some(({ tag }) => /^(?:pre|caption)$/.test(tag)) ? VERSE : lineEnd);
      } else if (tag === 'img') {
        if (attributes.includes('class="inline"'))
          this.text += SIGN + pictureOf(token).join('|') + SIGN;
        else this.addPicture(token);
      } else if (close) {
        for (let { spanned } = open[open.length - 1]; spanned > 0; spanned--) this.mark(CELL);
        if (tag === 'a' || tag === 'tr') this.text += LINK + LINK;
        if (/^(?:t[dh]|div|blockquote)$/.test(tag)) this.add(' ', style);
        if (/^(?:tr|caption|pre)$/.test(tag)) this.mark(VERSE);
        if (tag === 'pre' || tag === 'table') this.mark(this.inNote ? NOTE : END);
        if (open.pop()?.isAuthor) this.mark(AUTHOR);
      } else {
        if (/^h[1-3]$/.test(tag) || attributes.includes('class="byline"')) this.mark(HEADING);
        else if (/^(?:pre|table)$/.test(tag) || attributes.includes('class="verse"'))
          this.mark(QUOTATION);
        else if (tag === 'p' && !this.text.endsWith(ENTRY)) this.mark(SENSE);
        if (/^t[dh]$/.test(tag)) this.mark(CELL);
        const classes = attributes.match(/class="([^"]*)"/)?.[1].split(' ') ?? [];
        const isAuthor =
          !this.inAuthor &&
          (classes.includes('rj') ||
            (classes.includes('au') &&
              (!INSIDE_SENTENCE.test(this.text) ||
                PART_OF_SPEECH.test(html.slice(0, match.index)))));
        if (isAuthor) this.mark(AUTHOR);
        open.push({
          tag,
          style: tagStyle(tag, classes, style),
          hidden: hidden || classes.includes('pr-full'),
          isAuthor,
          isSpeech: isSpeech || classes.includes('pos'),
          spanned: Number(attributes.match(/colspan="(\d+)"/)?.[1] ?? 1) - 1,
        });
        const href = attributes.match(/href="(?:(?:\/entry\/|#)([^"#]*)|(\/pronunciation[^"]*))/);
        if (href) this.text += LINK + decodeURIComponent(href[1] ?? href[2]) + LINK;
        const author = attributes.match(/data-author="([^"]*)"/)?.[1];
        if (author) this.text += LINK + AUTHORS + author + LINK;
      }
    }
  }

  addPicture(html: string): void {
    const caption = new EntryText();
    caption.addHtml(html.match(/<figcaption>(.*)<\/figcaption>/s)?.[1] ?? '', 0);
    caption.endAddition();
    this.text += ['', pictureOf(html).join('|'), caption.text.trim(), ''].join(PICTURE);
  }

  endParagraph(): void {
    this.endAddition();
    this.text = `${this.text.trimEnd()}\n`;
    this.style = 0;
  }
}

/**
 * The file, width, height, description and scale notes of a picture, then the abbreviation for the
 * Appendix if it is only there. For a picture made of letters, its lines are the description.
 */
function pictureOf(html: string): string[] {
  const lines = html
    .match(/<pre>(.*)<\/pre>/s)?.[1]
    .replace(/ /g, TIE)
    .split('\n');
  if (lines)
    return [
      '',
      `${Math.max(...lines.map(({ length }) => length)) * GRID_COLUMN}`,
      `${lines.length * GRID_ROW}`,
      lines.join(' '),
    ];
  const image = html.match(/src="([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]*)"/);
  if (!image) throw new Error(`A picture without a size or description: ${html}`);
  const description = new EntryText();
  description.addHtml(image[4], 0);
  const [, file, width, height] = image;
  const appendix = isInAppendix(file) ? 'App.' : '';
  return [file, width, height, description.text, scaleNotes(file), appendix];
}

function tagStyle(tag: string, classes: string[], outer: number): number {
  let style = outer;
  if (classes.includes('plain')) style &= ~(ITALIC | BOLD | SMALL_CAPS);
  if (classes.includes('pr')) style &= ~(BOLD | SMALL_CAPS);
  if (classes.includes('qex')) style &= ~MUTED;
  if (classes.some((name) => MUTED_CLASSES.has(name))) style |= MUTED;
  if (classes.includes('later')) style |= LATER;
  if (classes.some((name) => SMALL_CLASSES.has(name))) style |= SMALL;
  if (classes.some((name) => SMALL_CAPS_CLASSES.has(name))) style |= SMALL_CAPS;
  if (classes.includes('language')) style |= LANGUAGE;
  if (/^(?:em|i)$/.test(tag) || classes.some((name) => ITALIC_CLASSES.has(name))) style |= ITALIC;
  if (/^(?:strong|b)$/.test(tag) || classes.some((name) => BOLD_CLASSES.has(name))) style |= BOLD;
  if (tag === 'sup') style |= SUPERSCRIPT;
  if (tag === 'sub') style |= SUBSCRIPT;
  if (classes.includes('vinc')) style |= OVERLINE;
  return style;
}

function addHeader(text: EntryText, parts: ReadonlyArray<HeaderPart>): void {
  for (const [i, part] of parts.entries()) {
    const content = 'text' in part ? part.text : part.html;
    if (i > 0 && !/^[,.;:!?)]/.test(content)) text.add(' ', 0);
    const html = part.html ?? escapeHtml(content);
    if (part.kind === 'headword') text.addHtml(html, BOLD);
    else if (part.kind === 'partOfSpeech') text.addHtml(`<span class="pos">${html}</span>`, 0);
    else text.addHtml(html, part.kind === 'inline' ? 0 : MUTED);
  }
  text.add(' ', 0);
}

function addContent(
  text: EntryText,
  blocks: ReadonlyArray<LexicalBlock>,
  inCompound = false
): void {
  for (const [index, block] of blocks.entries()) {
    switch (block.kind) {
      case 'sense':
        text.add(' ', 0);
        if (!inCompound && blocks.slice(0, index).some(({ kind }) => kind === 'sense'))
          text.mark(SENSE);
        text.addHtml(
          block.number.replace(/[a-z]/, '<em>$&</em>'),
          (/[a-z]/.test(block.number) ? 0 : BOLD | SMALL) | (block.numberLater ? LATER : 0)
        );
        text.add(TIE, 0);
        addContent(text, block.content, inCompound);
        break;
      case 'compound': {
        text.add(' ', 0);
        text.mark(COMPOUND);
        text.addHtml(block.headwordHtml, 0);
        const next = block.content.find((child) => child.kind !== 'figure');
        if (next && (!('html' in next) || !/^[\s,.;:!?)]/.test(next.html))) text.add(' ', 0);
        addContent(text, block.content, true);
        break;
      }
      case 'section':
        text.add(block.content[0]?.kind === 'label' ? ' — ' : ' ', 0);
        addContent(text, block.content, inCompound);
        break;
      case 'quotation':
        text.add(' ', 0);
        text.mark(QUOTATION);
        text.addHtml(block.html, MUTED | ITALIC, VERSE);
        for (const [i, author] of block.authors.entries()) {
          text.mark(AUTHOR);
          text.addHtml(block.authorsHtml?.[i] ?? author, MUTED);
          text.mark(AUTHOR);
        }
        text.mark(END);
        break;
      case 'forms':
        if (DERIVED_WORD.test(block.html)) {
          text.add(/—\s*$/.test(text.text) ? ' ' : ' — ', 0);
          text.addHtml(block.html, 0);
          break;
        }
        text.add(' ', 0);
        text.addHtml(block.html, MUTED);
        break;
      case 'note':
        text.add(' ', 0);
        text.mark(NOTE);
        text.addHtml(block.html, MUTED, NOTE);
        text.mark(END);
        break;
      case 'legend':
        text.add(' ', 0);
        text.mark(LEGEND);
        text.addHtml(block.html, MUTED);
        text.mark(END);
        break;
      case 'synonyms':
      case 'usage':
        text.add(' ', 0);
        text.mark(SYNONYMS);
        text.addHtml(block.html, MUTED);
        break;
      case 'figure':
        text.addPicture(block.html);
        break;
      case 'definition':
      case 'text':
        text.addHtml(block.html, 0);
        break;
      case 'label':
        text.add(' ', 0);
        text.addHtml(block.html, MUTED | ITALIC | SMALL);
        break;
      case 'etymology':
        text.add(' ', 0);
        text.addHtml(markLanguages(block.html), MUTED);
    }
  }
}

function tidy(text: string): string {
  return tieDots(text)
    .replace(/☞ /g, `☞${TIE}`)
    .replace(/ (?=[\uE000-\uF000]* )/g, '')
    .replace(/ (?=[\uE000-\uE3FF\uF00B\uF00C]*[,;][\uE000-\uE3FF]* )/g, '');
}

export function entryText(entry: DictionaryEntry): string {
  const text = new EntryText(entry.later ? LATER : 0);
  for (const homograph of entry.homographs) {
    addHeader(text, homograph.header);
    const next = homograph.content.find(({ kind }) => kind !== 'figure');
    if (
      homograph.header.at(-1)?.kind === 'partOfSpeech' &&
      next?.kind === 'forms' &&
      PLURAL.test(next.html)
    )
      text.add('; ', MUTED);
    addContent(text, homograph.content);
    text.endParagraph();
  }
  return ENTRY + entry.slug + ENTRY + tidy(text.text);
}

/** The text of a section outside the entries, with a slug for each place that has an address. */
function sectionText(blocks: ReadonlyArray<Block>): string {
  const text = new EntryText();
  for (const { id, html } of blocks) {
    if (id && text.text) text.endParagraph();
    if (id) text.mark(`${ENTRY}/${id}${ENTRY}`);
    text.addHtml(html, 0, VERSE);
  }
  text.endParagraph();
  return tidy(text.text);
}

/** What `find` returns for the headwords of an entry, one line for each, or nothing if none has any. */
function headwordsText<T>(
  { slug, later, homographs }: DictionaryEntry,
  find: (homograph: Homograph, id: string) => T | undefined,
  add: (text: EntryText, found: T) => void
): string {
  const lines = homographs.map((homograph, place) => {
    const id = headwordId(slug, place);
    const found = find(homograph, id);
    // An empty line keeps the place of a headword without it.
    if (!found) return '\n';
    const text = new EntryText(later ? LATER : 0);
    const kinds = ['headword', 'partOfSpeech'];
    addHeader(
      text,
      kinds.flatMap((kind) => homograph.header.find((part) => part.kind === kind) ?? [])
    );
    add(text, found);
    text.endParagraph();
    return text.text;
  });
  return lines.some((line) => line !== '\n') ? ENTRY + slug + ENTRY + lines.join('') : '';
}

/** The synonyms of an entry. */
function thesaurusText(entry: DictionaryEntry, thesaurus: ReadonlyMap<string, Synonyms>): string {
  return headwordsText(
    entry,
    (_, id) => thesaurus.get(id),
    (text, synonyms) => {
      for (const [i, { name, kind, words }] of groupSynonyms(synonyms).entries()) {
        if (kind === 'source' || kind === 'opposites') {
          if (i) text.mark(SYNONYMS);
          text.add(name, SMALL_CAPS | MUTED);
          text.add(' — ', 0);
        } else if (name) {
          text.add(name, SMALL | (kind === 'label' ? ITALIC : BOLD));
          text.add(TIE, 0);
        }
        text.addHtml(`${wordsHtml(words)}. `, 0);
      }
    }
  );
}

/** The definitions of an entry that quote an author, without the quotations from others. */
function quotationsText(entry: DictionaryEntry, author: string): string {
  const homographs = entry.homographs.map((homograph, place) => ({
    ...homograph,
    header: homograph.header.map((part) =>
      part.kind === 'headword'
        ? {
            ...part,
            html: `<a href="${hrefOf(headwordId(entry.slug, place))}">${part.html ?? escapeHtml(part.text)}</a>`,
          }
        : part
    ),
  }));
  const isTheirs = ({ authors }: Quotation) =>
    authors.some((name) => quotationAuthor(name, entry.key).slug === author);
  const find = ({ content }: Homograph) => {
    const found = leadingTo(content, isTheirs);
    return found.length ? found : undefined;
  };
  return tidy(headwordsText({ ...entry, homographs }, find, addContent));
}

function markSyllables(text: string, syllables: Syllables): string {
  const seen = new Set<string>();
  return text.replace(
    /\uF000[^\uF000]*\uF000|\uF001[^\uF001]*\uF001|\uF002[^\uF002]*\uF002[^\uF002]*\uF002|\uF00D[^\uF00D]*\uF00D|[^ \n\u00A0\uE000-\uF010]+/g,
    (part) => {
      if (/^[\uF000-\uF002\uF00D]/.test(part) || seen.has(part)) return part;
      seen.add(part);
      return syllables.mark(part, SYLLABLE);
    }
  );
}

/** Finds the entry that a link names, perhaps by another spelling of the word. */
function findSlug(slug: string, db: Database): string | undefined {
  return db
    .query<{ slug: string }, [string, string]>(
      'SELECT slug FROM entries WHERE slug = ? OR key = (SELECT key FROM aliases WHERE normalized_key = ?) ORDER BY slug = ?1 DESC'
    )
    .get(slug, normalizeLookup(slug.replace(/_/g, ' ')))?.slug;
}

function resolveLinks(text: string, db: Database): string {
  return text.replace(/\uF000([^\uF000]*)\uF000/g, (link, slug: string) => {
    const found = slug && !isSection(slug) && findSlug(slug, db);
    return found ? LINK + found + LINK : link;
  });
}

/** Leaves out the addresses of authors, which take no room on a page. */
const countCharacters = (text: string) =>
  text.replace(/\uF000\/authors\/[^\uF000]*|[\uE000-\uF8FF]/g, '').length;

interface ChunkRow extends ChunkSummary {
  synonyms: string;
  thesaurusCharacters: number;
  thesaurus: string;
}

/** The pieces of the book's text, in order. */
export function chunkList(db: Database): DictionaryChunk[] {
  return db
    .query<ChunkRow, []>(
      'SELECT first, headword, characters, file, synonyms, thesaurus_characters AS thesaurusCharacters, thesaurus FROM text_chunks ORDER BY id'
    )
    .all()
    .map(({ thesaurusCharacters, thesaurus, ...chunk }) => ({
      ...chunk,
      thesaurus: { characters: thesaurusCharacters, file: thesaurus },
    }));
}

export function writeTextChunks(db: Database): number {
  db.run('DROP TABLE IF EXISTS text_chunks');
  db.run(
    'CREATE TABLE text_chunks (id INTEGER PRIMARY KEY, first TEXT NOT NULL, headword TEXT NOT NULL, characters INTEGER NOT NULL, file TEXT NOT NULL, synonyms TEXT NOT NULL, thesaurus_characters INTEGER NOT NULL, thesaurus TEXT NOT NULL)'
  );
  db.run('DROP TABLE IF EXISTS author_chunks');
  db.run(
    'CREATE TABLE author_chunks (id INTEGER PRIMARY KEY, author TEXT NOT NULL, first TEXT NOT NULL, headword TEXT NOT NULL, characters INTEGER NOT NULL, file TEXT NOT NULL)'
  );
  db.run('DROP TABLE IF EXISTS text_files');
  db.run('CREATE TABLE text_files (file TEXT PRIMARY KEY, text TEXT NOT NULL)');
  const insert = db.prepare('INSERT INTO text_chunks VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const insertQuoted = db.prepare(
    'INSERT INTO author_chunks (author, first, headword, characters, file) VALUES (?, ?, ?, ?, ?)'
  );
  const insertFile = db.prepare('INSERT OR IGNORE INTO text_files VALUES (?, ?)');
  /** The name changes with the text, so that a browser never has to ask whether its copy is current. */
  function addFile(text: string): string {
    const file = `${createHash('sha256').update(text).digest('hex').slice(0, 12)}.txt`;
    insertFile.run(file, text);
    return file;
  }
  const thesaurus = buildThesaurus(db);
  const order = db
    .query<{ key: string; slug: string }, []>('SELECT key, slug FROM entries')
    .all()
    .map(({ key, slug }) => ({ key, slug, filing: filingKey(slug) }))
    .sort((a, b) =>
      a.filing < b.filing ? -1 : a.filing > b.filing ? 1 : a.key.length - b.key.length
    );
  const linkTo = (index: number) => {
    const entry = order[index];
    return entry && { key: entry.key, slug: entry.slug };
  };
  const read = db.query<{ data: string }, [string]>('SELECT data FROM entries WHERE key = ?');
  const syllables = new Syllables();
  for (const { data } of db.query<{ data: string }, []>('SELECT data FROM entries').iterate()) {
    const entry: DictionaryEntry = JSON.parse(data);
    syllables.add(entry);
  }
  const quoted = new Map(
    quotedAuthors(db).map(({ slug }) => [
      slug,
      new Array<Omit<ChunkSummary, 'file'> & { text: string }>(),
    ])
  );
  let id = 0;
  const addSection = ({ id: name, title, blocks }: Section) => {
    const html = blocks.map((block) => block.html).join('');
    for (const [, author] of html.matchAll(/data-author="([^"]*)"/g))
      if (!quoted.has(author)) throw new Error(`No entry quotes "${author}", as a row says.`);
    const text = resolveLinks(sectionText(blocks), db);
    const characters = countCharacters(text);
    const file = addFile(markSyllables(text, syllables));
    insert.run(id++, `/${name}`, title, characters, file, addFile('{}'), characters, file);
  };
  readFrontMatter().slice(1).forEach(addSection);
  const gallery = new Gallery();
  let first = order[0];
  let previous = first;
  let text = '';
  let characters = 0;
  let thesaurusPart = '';
  let synonyms: Record<string, Synonyms> = {};
  let pages: Record<string, WordPage> = {};
  let definitions: Record<string, string> = {};
  const finish = () => {
    const file = addFile(markSyllables(text, syllables));
    insertFile.run(wordPagesFile({ file }), JSON.stringify(pages));
    insertFile.run(definitionsFile({ file }), JSON.stringify(definitions));
    insert.run(
      id++,
      first.filing,
      first.key,
      characters,
      file,
      addFile(JSON.stringify(synonyms)),
      countCharacters(thesaurusPart),
      addFile(markSyllables(thesaurusPart, syllables))
    );
    text = thesaurusPart = '';
    characters = 0;
    synonyms = {};
    pages = {};
    definitions = {};
  };
  db.transaction(() => {
    for (const [index, entry] of order.entries()) {
      if (characters >= CHUNK_CHARACTERS && entry.filing !== previous.filing) {
        finish();
        first = entry;
      }
      const row = read.get(entry.key);
      if (!row) continue;
      const data: DictionaryEntry = JSON.parse(row.data);
      gallery.add(data);
      const linked = {
        ...data,
        homographs: data.homographs.map((homograph, place) => ({
          ...homograph,
          content: linkAuthors(
            withPictures(homograph.content, headwordId(data.slug, place)),
            data.key,
            (author) => quoted.has(author)
          ),
        })),
      };
      const added = resolveLinks(entryText(linked), db);
      text += added;
      characters += countCharacters(added);
      thesaurusPart += thesaurusText(data, thesaurus);
      for (const author of new Set(entryQuotations(data).map(({ slug }) => slug))) {
        const parts = quoted.get(author);
        if (!parts) continue;
        let part = parts.at(-1);
        if (!part || part.characters >= CHUNK_CHARACTERS) {
          part = { first: entry.filing, headword: entry.key, characters: 0, text: '' };
          parts.push(part);
        }
        const text = resolveLinks(quotationsText(data, author), db);
        part.text += text;
        part.characters += countCharacters(text);
      }
      const shown = wordPage(linked, thesaurus, (slug) => findSlug(slug, db));
      for (const place of data.homographs.keys()) {
        const key = headwordId(data.slug, place);
        const found = thesaurus.get(key);
        if (found) synonyms[key] = found;
        definitions[key] = shown.definitions[place];
      }
      pages[entry.slug] = {
        ...shown.page,
        previous: linkTo(index - 1),
        next: linkTo(index + 1),
      };
      previous = entry;
    }
    finish();
    gallery.sections().forEach(addSection);
    for (const [author, parts] of quoted)
      for (const { first, headword, characters, text } of parts)
        insertQuoted.run(
          author,
          first,
          headword,
          characters,
          addFile(markSyllables(text, syllables))
        );
  })();
  return id;
}

if (import.meta.main) {
  const db = new Database(DATABASE_FILE);
  console.log(`${writeTextChunks(db)} text chunks written`);
  db.close();
}
