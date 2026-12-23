import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'cheerio';
import { readDictionarySource } from './dictionary-source';

interface PrintingVariant {
  key: string;
  printings: Record<string, string>;
  follows: string;
}

function isPrintingVariant(value: unknown): value is PrintingVariant {
  return (
    value !== null &&
    typeof value === 'object' &&
    'key' in value &&
    typeof value.key === 'string' &&
    'follows' in value &&
    typeof value.follows === 'string' &&
    'printings' in value &&
    value.printings !== null &&
    typeof value.printings === 'object' &&
    Object.values(value.printings).every((text) => typeof text === 'string')
  );
}

const letters = (text: string) => text.normalize('NFKD').replace(/\s+/g, '');

test('each printing variant follows one of its printings, whose text the record has', () => {
  const source = readDictionarySource();
  const lines = readFileSync(
    join(import.meta.dir, '..', 'reports', 'dictionary-printing-variants.jsonl'),
    'utf8'
  )
    .split('\n')
    .filter(Boolean);
  const wrong = lines.filter((line) => {
    const row: unknown = JSON.parse(line);
    if (!isPrintingVariant(row)) return true;
    const printed = row.printings[row.follows];
    const $ = load(source.get(row.key) ?? '');
    $('figure').remove();
    const record = letters($.text());
    return printed === undefined || !record.includes(letters(printed));
  });
  expect(wrong).toEqual([]);
});
