import { Database } from 'bun:sqlite';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FRONT_MATTER_FILE } from '../app/lib/printed-blocks';
import { GUIDE_FILE } from '../app/lib/pronunciation-guide';

export const SOURCE_FILE = join(import.meta.dir, '..', 'src', 'dict.jsonl');
/** The folder that Cloudflare saves from one build to the next. */
const CACHE = join(import.meta.dir, '..', '.next', 'cache');
export const DATABASE_FILE = join(CACHE, 'dictionary.db');
/** Only what the book printed, without the later additions. */
export const PRINTED_DATABASE_FILE = join(CACHE, 'dictionary-1913.db');
export const LATER_ADDITIONS_FILE = join(
  import.meta.dir,
  '..',
  'reports',
  'dictionary-later-additions.jsonl'
);
export const PICTURES_FILE = join(import.meta.dir, '..', 'reports', 'dictionary-pictures.jsonl');

export function isSourceEntry(value: unknown): value is { key: string; html: string } {
  return (
    value !== null &&
    typeof value === 'object' &&
    'key' in value &&
    'html' in value &&
    typeof value.key === 'string' &&
    typeof value.html === 'string'
  );
}

export function readDictionarySource(): Map<string, string> {
  const source = new Map<string, string>();
  for (const line of readFileSync(SOURCE_FILE, 'utf8').split('\n')) {
    if (!line) continue;
    const entry: unknown = JSON.parse(line);
    if (!isSourceEntry(entry)) throw new Error(`Invalid dictionary line: ${line.slice(0, 80)}`);
    if (source.has(entry.key)) throw new Error(`Duplicate dictionary key: ${entry.key}`);
    source.set(entry.key, entry.html);
  }
  return source;
}

export function serializeDictionarySource(source: ReadonlyMap<string, string>): string {
  return [...source.keys()]
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((key) => `${JSON.stringify({ key, html: source.get(key) })}\n`)
    .join('');
}

export function writeDictionarySource(source: ReadonlyMap<string, string>): void {
  writeFileSync(SOURCE_FILE, serializeDictionarySource(source));
}

/** The two dictionaries of synonyms, and what a model made of the likeness between words. */
const THESAURUS_FILES = ['soule', 'ordway', 'judged'].map((name) =>
  join(import.meta.dir, '..', 'src', `${name}.jsonl`)
);

/** Changes with the dictionary, and with the code that turns it into the database. */
export async function sourceFingerprint(
  files: ReadonlyArray<string> = [
    SOURCE_FILE,
    LATER_ADDITIONS_FILE,
    PICTURES_FILE,
    GUIDE_FILE,
    FRONT_MATTER_FILE,
    ...THESAURUS_FILES,
  ]
): Promise<string> {
  const hash = createHash('sha256');
  const { outputs } = await Bun.build({
    entrypoints: [join(import.meta.dir, 'build-db.ts')],
    target: 'bun',
  });
  for (const code of outputs) hash.update(await code.text());
  for (const file of files) hash.update(readFileSync(file));
  return hash.digest('hex');
}

/** The fingerprint of the sources that the database was built from. */
export function databaseFingerprint(): string | undefined {
  if (!existsSync(DATABASE_FILE)) return undefined;
  const db = new Database(DATABASE_FILE, { readonly: true });
  const source = db.query<{ fingerprint: string }, []>('SELECT fingerprint FROM source').get();
  db.close();
  return source?.fingerprint;
}
