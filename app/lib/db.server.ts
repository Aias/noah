import 'server-only';
import { join } from 'node:path';
import BetterSqlite3 from 'better-sqlite3';
import { filingKey } from '~/(dictionary)/format';

const db = new BetterSqlite3(join(process.cwd(), '.next', 'cache', 'dictionary.db'), {
  readonly: true,
});

/** The names of the files that the browser loads. */
export function getTextFiles(): Array<{ file: string }> {
  return db.prepare<[], { file: string }>('SELECT file FROM text_files').all();
}

export function getText(file: string): string | undefined {
  return db
    .prepare<[string], { text: string }>('SELECT text FROM text_files WHERE file = ?')
    .get(file)?.text;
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
