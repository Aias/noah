import { Database } from 'bun:sqlite';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { normalizeLookup } from '../app/lib/lookup';
import type { DictionaryEntry } from '../app/lib/types';
import {
  DATABASE_FILE,
  databaseFingerprint,
  PRINTED_DATABASE_FILE,
  readDictionarySource,
  sourceFingerprint,
} from './dictionary-source';
import { createEntryReferences, decodeEntryKey } from './entry-references';
import { subjects } from './gallery';
import { labelList } from './labels';
import { markLaterAdditions, printedEntry, readLaterAdditions } from './later-additions';
import { parseEntry } from './parse-entry';
import { entryQuotations } from './quotation-authors';
import { authorList } from './quoted-authors';
import { chunkList } from './text-chunks';
import { indexSummary } from './text-index';
import { wordList } from './word-list';

/** What the website and its API read beside the text. */
const LISTS = join(import.meta.dir, '..', 'app', 'data');
const PROGRESS_EVERY = 10000;

// ─── Database writer ─────────────────────────────────────

function createDatabase(file: string) {
  mkdirSync(dirname(file), { recursive: true });
  rmSync(file, { force: true });

  const db = new Database(file);

  db.run('PRAGMA journal_mode = MEMORY');
  db.run('PRAGMA synchronous = OFF');
  db.run('PRAGMA temp_store = MEMORY');

  db.run(`
    CREATE TABLE entries (
      key TEXT PRIMARY KEY,
      normalized_key TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      data TEXT NOT NULL,
      uses INTEGER NOT NULL DEFAULT 0
    )
  `);
  db.run('CREATE TABLE aliases (normalized_key TEXT PRIMARY KEY, key TEXT NOT NULL)');
  db.run(
    'CREATE TABLE quotations (author_slug TEXT NOT NULL, author TEXT NOT NULL, cited TEXT NOT NULL, key TEXT NOT NULL, html TEXT NOT NULL, citation TEXT, owner_id TEXT, owner_label TEXT)'
  );

  const insert = db.prepare(
    'INSERT INTO entries (key, normalized_key, slug, data) VALUES ($key, $normalizedKey, $slug, $data)'
  );
  const insertQuotation = db.prepare(
    'INSERT INTO quotations (author_slug, author, cited, key, html, citation, owner_id, owner_label) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insertAlias = db.prepare('INSERT INTO aliases (normalized_key, key) VALUES (?, ?)');

  db.run('BEGIN');

  return {
    addEntry(entry: DictionaryEntry): void {
      insert.run({
        $key: entry.key,
        $normalizedKey: normalizeLookup(decodeEntryKey(entry.key)),
        $slug: entry.slug,
        $data: JSON.stringify(entry),
      });
      for (const { slug, name, cited, html, citation, owner } of entryQuotations(entry))
        insertQuotation.run(
          slug,
          name,
          cited,
          entry.key,
          html,
          citation,
          owner?.id ?? null,
          owner?.label ?? null
        );
    },
    finish(aliases: Iterable<[string, string]>): void {
      for (const [alias, key] of aliases) insertAlias.run(alias, key);
      db.run('COMMIT');
      db.run('CREATE INDEX idx_normalized_key ON entries(normalized_key)');
      db.run('CREATE INDEX idx_quotations_author ON quotations(author_slug)');
      db.run(`
        CREATE TABLE authors AS
        SELECT author_slug AS slug, MIN(author) AS name, COUNT(*) AS quotation_count
        FROM quotations WHERE author <> cited GROUP BY author_slug
      `);
      db.close();
    },
  };
}

/** Writes the entries to the first file, and what the book printed of them to the second. */
function writeEntries(sourceData: Map<string, string>, file: string, printedFile: string): void {
  const all = createDatabase(file);
  const printed = createDatabase(printedFile);
  const references = createEntryReferences(sourceData, parseEntry);
  const laterAdditions = readLaterAdditions();
  const keys = new Set(sourceData.keys());
  /** The printed entries by the keys of the whole ones. */
  const printedEntries = new Map<string, { key: string; isLater?: (name: string) => boolean }>();
  let errorCount = 0;

  for (const [i, key] of Array.from(keys).entries()) {
    try {
      const rawHtml = sourceData.get(key);
      if (rawHtml === undefined) continue;

      const entry = references.unlinked.get(key) ?? parseEntry(key, rawHtml, references.resolve);
      const additions = laterAdditions.get(key);
      for (const { owner, text } of markLaterAdditions(entry, additions ?? []))
        console.warn(`Later text in "${key}" at ${owner} marks nothing: ${text}`);
      all.addEntry(entry);
      const left = additions ? printedEntry(entry) : { entry };
      if (left) {
        const { key: printedKey } = left.entry;
        const name = printedKey !== entry.key && keys.has(printedKey) ? entry.key : printedKey;
        printed.addEntry({ ...left.entry, key: name });
        printedEntries.set(entry.key, { ...left, key: name });
      }
    } catch (err) {
      errorCount++;
      if (errorCount <= 10) {
        console.error(`Error parsing "${key}":`, err);
      }
    } finally {
      sourceData.delete(key);
    }

    if ((i + 1) % PROGRESS_EVERY === 0) {
      console.log(`  ${i + 1}/${keys.size} parsed...`);
    }
  }

  console.log(`Parsed ${keys.size - errorCount} entries (${errorCount} errors)`);
  if (errorCount > 0) throw new Error('The database is missing entries that failed to parse.');
  all.finish(references.aliases);
  const printedAliases = references.aliasesAmong(new Set(printedEntries.keys()));
  for (const [name, key] of printedAliases) {
    const entry = printedEntries.get(key);
    if (!entry || entry.isLater?.(name)) printedAliases.delete(name);
    else printedAliases.set(name, entry.key);
  }
  for (const { key } of printedEntries.values()) {
    const name = normalizeLookup(decodeEntryKey(key));
    if (!printedAliases.has(name)) printedAliases.set(name, key);
  }
  printed.finish(printedAliases);
}

async function writeText(...args: string[]): Promise<void> {
  const script = join(import.meta.dir, 'text-chunks.ts');
  const { exited } = Bun.spawn(['bun', script, ...args], {
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  if (await exited) throw new Error(`The text of ${args[0]} was not written.`);
}

async function writeDatabases(sourceData: Map<string, string>, fingerprint: string) {
  const [file, printedFile] = [DATABASE_FILE, PRINTED_DATABASE_FILE].map(
    (name) => `${name}.unfinished`
  );
  writeEntries(sourceData, file, printedFile);
  await Promise.all([writeText(file), writeText(printedFile, '--printed')]);
  const db = new Database(file);
  db.run('CREATE TABLE source (fingerprint TEXT NOT NULL)');
  db.run('INSERT INTO source VALUES (?)', [fingerprint]);
  db.close();
  renameSync(printedFile, PRINTED_DATABASE_FILE);
  renameSync(file, DATABASE_FILE);
  console.log(`Databases written to ${dirname(DATABASE_FILE)}`);
}

function writeLists(file: string, folder: string): void {
  const db = new Database(file, { readonly: true });
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'words.txt'), wordList(db));
  writeFileSync(join(folder, 'chunks.json'), JSON.stringify(chunkList(db)));
  writeFileSync(join(folder, 'text-index.json'), indexSummary(db));
  writeFileSync(join(folder, 'authors.json'), JSON.stringify(authorList(db)));
  writeFileSync(join(folder, 'labels.json'), JSON.stringify(labelList(db)));
  db.close();
}

// ─── Main ────────────────────────────────────────────────

function isForced(args: ReadonlyArray<string>): boolean {
  const unknown = args.find((arg) => arg.startsWith('-') && arg !== '--force' && arg !== '-f');
  if (unknown) throw new Error(`Unknown option: ${unknown}`);
  return args.includes('--force') || args.includes('-f');
}

async function main(force: boolean): Promise<void> {
  const fingerprint = await sourceFingerprint();
  if (!force && databaseFingerprint() === fingerprint) {
    console.log('The dictionary and its parser are unchanged. Skipping database rebuild.');
  } else {
    console.log('Reading source dictionary...');
    const data = readDictionarySource();
    console.log(`Found ${data.size} entries`);

    console.log('Parsing entries and writing the databases...');
    await writeDatabases(data, fingerprint);
  }
  writeLists(DATABASE_FILE, LISTS);
  writeLists(PRINTED_DATABASE_FILE, join(LISTS, '1913'));
  writeFileSync(join(LISTS, 'subjects.json'), JSON.stringify(subjects()));
}

if (import.meta.main) await main(isForced(Bun.argv.slice(2)));
