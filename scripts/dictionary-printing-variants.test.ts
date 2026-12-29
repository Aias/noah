import { expect, test } from 'bun:test';
import { load } from 'cheerio';
import { readDictionarySource } from './dictionary-source';
import { reportRows } from './test-fixtures';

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
  const wrong = reportRows('dictionary-printing-variants.jsonl').filter((row) => {
    if (!isPrintingVariant(row)) return true;
    const printed = row.printings[row.follows];
    const $ = load(source.get(row.key) ?? '');
    $('figure').remove();
    const record = letters($.text());
    return printed === undefined || !record.includes(letters(printed));
  });
  expect(wrong).toEqual([]);
});
