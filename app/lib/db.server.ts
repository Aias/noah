import 'server-only';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import BetterSqlite3 from 'better-sqlite3';
import { filingKey, type ChunkSummary, type DictionaryChunk } from '~/(dictionary)/format';

const db = new BetterSqlite3(join(process.cwd(), '.next', 'cache', 'dictionary.db'), {
  readonly: true,
});

type ChunkRow = Pick<ChunkSummary, 'first' | 'headword' | 'characters'> & {
  text: string;
  thesaurusCharacters: number;
  thesaurus: string;
  synonyms: string;
};

/** What the browser loads, by the names of its files. */
const files = new Map<string, string>();

/** The name changes with the text, so that a browser never has to ask whether its copy is current. */
function addFile(text: string): string {
  const name = `${createHash('sha256').update(text).digest('hex').slice(0, 12)}.txt`;
  files.set(name, text);
  return name;
}

/** Pieces of the whole dictionary's text, in alphabetical order. */
const chunks = db
  .prepare<[], ChunkRow>(
    'SELECT first, headword, characters, text, thesaurus_characters AS thesaurusCharacters, thesaurus, synonyms FROM text_chunks ORDER BY id'
  )
  .all()
  .map(({ text, thesaurusCharacters, thesaurus, synonyms, ...chunk }): DictionaryChunk => ({
    ...chunk,
    file: addFile(text),
    synonyms: addFile(synonyms),
    thesaurus: { characters: thesaurusCharacters, file: addFile(thesaurus) },
  }));

export function getTextChunks(): ReadonlyArray<DictionaryChunk> {
  return chunks;
}

export function getTextFiles(): string[] {
  return Array.from(files.keys());
}

export function getText(file: string): string | undefined {
  return files.get(file);
}

/** Pairs of letters that fewer words start with are left out. */
const FEWEST_WORDS = 10;

/** The pairs of letters that many words start with, in alphabetical order. */
export function getPairs(): string[] {
  const words = new Map<string, number>();
  for (const { slug } of db.prepare<[], { slug: string }>('SELECT slug FROM entries').all()) {
    const pair = filingKey(slug).slice(0, 2);
    words.set(pair, (words.get(pair) ?? 0) + 1);
  }
  return Array.from(words.keys())
    .filter((pair) => /^[a-z]{2}$/.test(pair) && (words.get(pair) ?? 0) >= FEWEST_WORDS)
    .sort();
}
