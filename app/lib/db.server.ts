import 'server-only';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { filingKey } from '~/(dictionary)/format';

const db = new DatabaseSync(join(process.cwd(), '.next', 'cache', 'dictionary.db'), {
  readOnly: true,
});

/** The names of the files that the browser loads. */
export function getTextFiles(): Array<{ file: string }> {
  return db
    .prepare('SELECT file FROM text_files')
    .all()
    .map(({ file }) => ({ file: String(file) }));
}

export function getText(file: string): string | undefined {
  const found = db.prepare('SELECT text FROM text_files WHERE file = ?').get(file);
  return found && String(found.text);
}

export function getSlugs(): string[] {
  return db
    .prepare('SELECT slug FROM entries ORDER BY slug')
    .all()
    .map(({ slug }) => String(slug));
}

/** Pairs of letters that fewer words start with are left out. */
const FEWEST_WORDS = 10;

/** The pairs of letters that many words start with, in alphabetical order. */
export function getPairs(): string[] {
  const words = new Map<string, number>();
  for (const slug of getSlugs()) {
    const pair = filingKey(slug).slice(0, 2);
    words.set(pair, (words.get(pair) ?? 0) + 1);
  }
  return Array.from(words.keys())
    .filter((pair) => /^[a-z]{2}$/.test(pair) && (words.get(pair) ?? 0) >= FEWEST_WORDS)
    .sort();
}
