import 'server-only';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import BetterSqlite3 from 'better-sqlite3';
import { filingKey, type ChunkSummary } from '~/(dictionary)/format';

const db = new BetterSqlite3(join(process.cwd(), '.next', 'cache', 'dictionary.db'), {
  readonly: true,
});

/** Pieces of the whole dictionary's text, in alphabetical order. */
const chunks = db
  .prepare<[], Omit<ChunkSummary, 'file'> & { text: string }>(
    'SELECT first, headword, characters, text FROM text_chunks ORDER BY id'
  )
  .all()
  .map((chunk) => ({ ...chunk, file: fileName(chunk.text) }));

/** The name changes with the text, so that a browser never has to ask whether its copy is current. */
function fileName(text: string): string {
  return `${createHash('sha256').update(text).digest('hex').slice(0, 12)}.txt`;
}

export function getTextChunks(): Array<ChunkSummary> {
  return chunks.map(({ first, headword, characters, file }) => ({
    first,
    headword,
    characters,
    file,
  }));
}

export function getText(file: string): string | undefined {
  return chunks.find((chunk) => chunk.file === file)?.text;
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
