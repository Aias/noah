import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readDictionarySource } from './dictionary-source';

const REPORTS = join(import.meta.dir, '..', 'reports');
export const ENTRY_SOURCES_FILE = join(import.meta.dir, '..', 'src', 'sources.jsonl');
const CORRECTED = new Set([
  'accepted-source-edit',
  'applied',
  'missing',
  'removed',
  'restored',
  'retain-existing-merge',
  'retained',
  'separated',
]);
/** What each category of later text names as its source, where that is not GCIDE. */
const TEXTS = new Map<unknown, string>([
  ['supplement-1913', '1913 Supplement text'],
  ['noah-editor', 'Noah'],
]);
const NOT_CORRECTIONS = new Set(['classification-2-retired', 'holds', 'illustrations']);

type Row = Record<string, unknown>;
interface Reading {
  readIn: unknown;
  rows: string[];
}
interface EntrySources {
  key: string;
  text: Set<string>;
  readIn?: unknown;
  pronunciations: Map<string, Reading>;
  corrections: Map<string, Reading>;
  pictures: { image: string; readIn: unknown }[];
}

function isRow(value: unknown): value is Row {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readRows(file: string): Row[] {
  return readFileSync(join(REPORTS, file), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const row: unknown = JSON.parse(line);
      if (!isRow(row)) throw new Error(`Invalid row in ${file}: ${line.slice(0, 80)}`);
      return row;
    });
}

function isCorrection(row: Row): boolean {
  const status = row.recordType ?? row.disposition ?? row.status ?? row.outcome ?? row.decision;
  return typeof status === 'string'
    ? CORRECTED.has(status)
    : !('resolution' in row) || 'new' in row;
}

function addReading(readings: Map<string, Reading>, readIn: unknown, row: string) {
  const place = JSON.stringify(readIn);
  const reading = readings.get(place);
  if (reading) reading.rows.push(row);
  else readings.set(place, { readIn, rows: [row] });
}

export function buildSources(): string {
  const dictionary = readDictionarySource();
  const entries = new Map(
    [...dictionary.keys()].map((key): [string, EntrySources] => [
      key,
      {
        key,
        text: new Set(),
        pronunciations: new Map(),
        corrections: new Map(),
        pictures: [],
      },
    ])
  );
  const entryOf = (row: Row) => (typeof row.key === 'string' ? entries.get(row.key) : undefined);

  const added = new Set<string>();
  for (const row of readRows('dictionary-later-additions.jsonl')) {
    const entry = entryOf(row);
    if (!entry) continue;
    entry.text.add(TEXTS.get(row.category) ?? 'GCIDE');
    if (row.scope === 'entry') added.add(entry.key);
  }
  for (const row of readRows('dictionary-entry-pages.jsonl')) {
    const entry = entryOf(row);
    if (entry) entry.readIn = row.readIn;
  }

  for (const file of readdirSync(REPORTS).sort()) {
    const ledger = /^dictionary-audit-(.+)\.jsonl$/.exec(file)?.[1];
    if (!ledger || NOT_CORRECTIONS.has(ledger)) continue;
    for (const row of readRows(file)) {
      if (!('readIn' in row)) {
        if (isCorrection(row)) throw new Error(`A correction in ${file} has no readIn`);
        continue;
      }
      const edit = isRow(row.decision) ? row.decision : row;
      const entry = entryOf(edit);
      if (!entry) continue;
      const name = typeof edit.id === 'string' ? `${ledger}/${edit.id}` : ledger;
      if (ledger.includes('pronunciation')) addReading(entry.pronunciations, row.readIn, name);
      else if (isCorrection(row)) addReading(entry.corrections, row.readIn, name);
    }
  }

  const pictures = new Map(
    readRows('dictionary-pictures.jsonl').map((row) => [row.image, row.readIn])
  );
  let lines = '';
  for (const [key, html] of dictionary) {
    const entry = entries.get(key);
    if (!entry) continue;
    for (const [, image = ''] of html.matchAll(/src="\/illustrations\/([^"]+)"/g)) {
      if (!pictures.has(image)) throw new Error(`${image} in ${key} has no source`);
      entry.pictures.push({ image, readIn: pictures.get(image) });
    }
    const { text, readIn, pronunciations, corrections } = entry;
    lines += `${JSON.stringify({
      key,
      text: added.has(key) && !readIn ? [...text] : ['1913 text', ...text],
      readIn,
      pronunciations: pronunciations.size > 0 ? [...pronunciations.values()] : undefined,
      corrections: corrections.size > 0 ? [...corrections.values()] : undefined,
      pictures: entry.pictures.length > 0 ? entry.pictures : undefined,
    })}\n`;
  }
  return lines;
}

if (import.meta.main) writeFileSync(ENTRY_SOURCES_FILE, buildSources());
