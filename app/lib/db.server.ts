import 'server-only';
import { join } from 'node:path';
import BetterSqlite3 from 'better-sqlite3';
import { filingKey, type ChunkSummary } from '~/(dictionary)/format';
import { normalizeLookup, rankHeadwords } from './lookup';
import { porterStem } from './stemmer';
import type { DictionaryEntry, SearchResult } from './types';

// Next route/page code runs in the Node runtime; Bun's SQLite API is still used in scripts/build-db.ts.
const DB_PATH = join(process.cwd(), 'app', 'data', 'dictionary.db');

let db: BetterSqlite3.Database | null = null;

function getDb(): BetterSqlite3.Database {
  if (!db) {
    db = new BetterSqlite3(DB_PATH, { readonly: true });
    db.pragma('cache_size = -64000');
  }
  return db;
}

function getEntry(word: string): DictionaryEntry | null {
  const query = getDb().prepare<[string], { data: string }>(
    'SELECT entries.data FROM aliases JOIN entries ON entries.key = aliases.key WHERE aliases.normalized_key = ?'
  );
  const normalized = normalizeLookup(word);
  const withoutDiaeresis = normalized
    .normalize('NFD')
    .replace(/\u0308/g, '')
    .normalize('NFC');
  const row = query.get(normalized) ?? query.get(withoutDiaeresis);
  return row ? JSON.parse(row.data) : null;
}

let headwords: Array<string> | null = null;

export function searchEntries(query: string, limit = 20): Array<SearchResult> {
  headwords ??= getDb()
    .prepare<[], { normalized_key: string }>('SELECT normalized_key FROM entries')
    .all()
    .map((row) => row.normalized_key);
  return getDb()
    .prepare<[string], SearchResult>(
      `SELECT entries.key,
              entries.slug,
              json_extract(entries.data, '$.homographs[0].partOfSpeech') AS partOfSpeech
       FROM json_each(?) AS ranked
       JOIN entries ON entries.normalized_key = ranked.value
       ORDER BY ranked.key`
    )
    .all(JSON.stringify(rankHeadwords(normalizeLookup(query), headwords, limit)));
}

/**
 * Fuzzy entry lookup: exact match → Porter stem → common headword variations.
 * Resolves the inflected forms on the page (plurals, tenses) to their headword.
 */
export function findClosestEntry(word: string): DictionaryEntry | null {
  const exact = getEntry(word);
  if (exact) return exact;

  const normalized = normalizeLookup(word);
  const stemmed = porterStem(normalized);
  if (stemmed === normalized) return null;

  const candidates = [
    stemmed,
    stemmed + 'e', // Porter strips silent -e (besiege → besieg, derive → deriv)
    ...(stemmed.endsWith('i') ? [stemmed.slice(0, -1) + 'y'] : []), // Porter converts -y → -i (fly → fli, apply → appli)
  ];

  for (const candidate of candidates) {
    const match = getEntry(candidate);
    if (match) return match;
  }

  return null;
}

/** Pieces of the whole dictionary's text, in alphabetical order. */
export function getTextChunks(): Array<ChunkSummary> {
  return getDb()
    .prepare<[], ChunkSummary>('SELECT first, headword, characters FROM text_chunks ORDER BY id')
    .all();
}

export function getTextChunk(id: number): string | null {
  return (
    getDb().prepare<[number], { text: string }>('SELECT text FROM text_chunks WHERE id = ?').get(id)
      ?.text ?? null
  );
}

/** Pairs of letters that fewer words start with are left out. */
const FEWEST_WORDS = 10;

/** The pairs of letters that many words start with, in alphabetical order. */
export function getPairs(): string[] {
  const words = new Map<string, number>();
  for (const { slug } of getDb().prepare<[], { slug: string }>('SELECT slug FROM entries').all()) {
    const pair = filingKey(slug).slice(0, 2);
    words.set(pair, (words.get(pair) ?? 0) + 1);
  }
  return Array.from(words.keys())
    .filter((pair) => /^[a-z]{2}$/.test(pair) && (words.get(pair) ?? 0) >= FEWEST_WORDS)
    .sort();
}
