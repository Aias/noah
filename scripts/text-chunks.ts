import { Database } from 'bun:sqlite';
import { createHash } from 'node:crypto';
import {
  BOLD,
  type ChunkSummary,
  type DictionaryChunk,
  ENTRY,
  ITALIC,
  LINK,
  MUTED,
  SMALL,
  SMALL_CAPS,
  SYLLABLE,
  SYNONYMS,
  TIE,
  VERSE,
  definitionsFile,
  escapeHtml,
  filingKey,
  headwordId,
  hrefOf,
  isSection,
  wordPagesFile,
} from '../app/(dictionary)/format';
import { groupSynonyms, wordsHtml } from '../app/(dictionary)/synonyms';
import { normalizeLookup } from '../app/lib/lookup';
import { readFrontMatter, type Block, type Section } from '../app/lib/printed-blocks';
import type { DictionaryEntry, Homograph, Quotation, Synonyms, WordPage } from '../app/lib/types';
import { DATABASE_FILE } from './dictionary-source';
import { addContent, addHeader, EntryText, entryText, LATER, tidy } from './entry-text';
import { Gallery, withPictures } from './gallery';
import { entryQuotations, quotationAuthor } from './quotation-authors';
import { leadingTo, linkAuthors, quotedAuthors } from './quoted-authors';
import { Syllables } from './syllables';
import { writeTextIndex } from './text-index';
import { buildThesaurus } from './thesaurus';
import { wordPage } from './word-page';

const CHUNK_CHARACTERS = 64_000;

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
    writeTextIndex(db, addFile);
  })();
  return id;
}

if (import.meta.main) {
  const db = new Database(DATABASE_FILE);
  console.log(`${writeTextChunks(db)} text chunks written`);
  db.close();
}
