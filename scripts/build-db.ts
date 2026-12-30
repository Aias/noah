import { Database } from 'bun:sqlite';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { normalizeLookup } from '../app/lib/lookup';
import {
  DATABASE_FILE,
  databaseFingerprint,
  readDictionarySource,
  sourceFingerprint,
} from './dictionary-source';
import { createEntryReferences, decodeEntryKey } from './entry-references';
import { subjects } from './gallery';
import { labelList } from './labels';
import { markLaterAdditions, readLaterAdditions } from './later-additions';
import { parseEntry } from './parse-entry';
import { entryQuotations } from './quotation-authors';
import { authorList } from './quoted-authors';
import { chunkList, writeTextChunks } from './text-chunks';
import { indexSummary } from './text-index';
import { wordList } from './word-list';

const UNFINISHED_FILE = `${DATABASE_FILE}.unfinished`;
/** What the website and its API read beside the text. */
const LISTS = join(import.meta.dir, '..', 'app', 'data');
const PROGRESS_EVERY = 10000;

// ─── Database writer ─────────────────────────────────────

function writeDatabase(
  sourceData: Map<string, string>,
  keys: ReadonlyArray<string>,
  fingerprint: string
): void {
  mkdirSync(dirname(DATABASE_FILE), { recursive: true });
  rmSync(UNFINISHED_FILE, { force: true });

  const db = new Database(UNFINISHED_FILE);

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
  const references = createEntryReferences(sourceData, parseEntry);
  const laterAdditions = readLaterAdditions();

  const insert = db.prepare(
    'INSERT INTO entries (key, normalized_key, slug, data) VALUES ($key, $normalizedKey, $slug, $data)'
  );
  const insertQuotation = db.prepare(
    'INSERT INTO quotations (author_slug, author, cited, key, html, citation, owner_id, owner_label) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  let parsedCount = 0;
  let errorCount = 0;

  const insertMany = db.transaction((entryKeys: ReadonlyArray<string>) => {
    for (let i = 0; i < entryKeys.length; i++) {
      const key = entryKeys[i];

      try {
        const rawHtml = sourceData.get(key);
        if (rawHtml === undefined) continue;

        const entry = references.unlinked.get(key) ?? parseEntry(key, rawHtml, references.resolve);
        for (const { owner, text } of markLaterAdditions(entry, laterAdditions.get(key) ?? []))
          console.warn(`Later text in "${key}" at ${owner} marks nothing: ${text}`);
        insert.run({
          $key: entry.key,
          $normalizedKey: normalizeLookup(decodeEntryKey(entry.key)),
          $slug: entry.slug,
          $data: JSON.stringify(entry),
        });
        for (const { slug, name, cited, html, citation, owner } of entryQuotations(entry)) {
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
        }
        parsedCount++;
      } catch (err) {
        errorCount++;
        if (errorCount <= 10) {
          console.error(`Error parsing "${key}":`, err);
        }
      } finally {
        sourceData.delete(key);
      }

      if ((i + 1) % PROGRESS_EVERY === 0) {
        console.log(`  ${i + 1}/${entryKeys.length} parsed...`);
      }
    }
  });

  insertMany(keys);
  const insertAlias = db.prepare('INSERT INTO aliases (normalized_key, key) VALUES (?, ?)');
  db.transaction(() => {
    for (const [alias, key] of references.aliases) {
      insertAlias.run(alias, key);
    }
  })();
  db.run('CREATE INDEX idx_normalized_key ON entries(normalized_key)');
  db.run('CREATE INDEX idx_quotations_author ON quotations(author_slug)');
  db.run(`
    CREATE TABLE authors AS
    SELECT author_slug AS slug, MIN(author) AS name, COUNT(*) AS quotation_count
    FROM quotations WHERE author <> cited GROUP BY author_slug
  `);
  writeTextChunks(db);
  db.run('CREATE TABLE source (fingerprint TEXT NOT NULL)');
  db.run('INSERT INTO source VALUES (?)', [fingerprint]);
  db.close();

  console.log(`Parsed ${parsedCount} entries (${errorCount} errors)`);
  if (errorCount > 0) throw new Error('The database is missing entries that failed to parse.');
  renameSync(UNFINISHED_FILE, DATABASE_FILE);
  console.log(`Database written to ${DATABASE_FILE}`);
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
    const keys = [...data.keys()];
    console.log(`Found ${keys.length} entries`);

    console.log('Parsing entries and writing database...');
    writeDatabase(data, keys, fingerprint);
  }
  const db = new Database(DATABASE_FILE, { readonly: true });
  mkdirSync(LISTS, { recursive: true });
  writeFileSync(join(LISTS, 'words.txt'), wordList(db));
  writeFileSync(join(LISTS, 'chunks.json'), JSON.stringify(chunkList(db)));
  writeFileSync(join(LISTS, 'text-index.json'), indexSummary(db));
  writeFileSync(join(LISTS, 'subjects.json'), JSON.stringify(subjects()));
  writeFileSync(join(LISTS, 'authors.json'), JSON.stringify(authorList(db)));
  writeFileSync(join(LISTS, 'labels.json'), JSON.stringify(labelList(db)));
  db.close();
}

if (import.meta.main) await main(isForced(Bun.argv.slice(2)));
