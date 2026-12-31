import 'server-only';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { filingKey } from '~/(dictionary)/format';

const open = (name: string) =>
  new DatabaseSync(join(process.cwd(), '.next', 'cache', name), { readOnly: true });
const db = open('dictionary.db');
/** Only what the book printed, without the later additions. */
const printed = open('dictionary-1913.db');

/** The names of the files that the browser loads. */
export function getTextFiles(): Array<{ file: string }> {
  const files = [db, printed].flatMap((database) =>
    database
      .prepare('SELECT file FROM text_files')
      .all()
      .map(({ file }) => String(file))
  );
  return Array.from(new Set(files), (file) => ({ file }));
}

export function getText(file: string): string | undefined {
  for (const database of [db, printed]) {
    const found = database.prepare('SELECT text FROM text_files WHERE file = ?').get(file);
    if (found) return String(found.text);
  }
  return undefined;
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
