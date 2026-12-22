import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'cheerio';
import { readDictionarySource } from './dictionary-source';

const HOLDS = join(import.meta.dir, '..', 'reports', 'dictionary-audit-holds.jsonl');
const SYMBOLS = [
  '[aeiou]\u0304\u030d?',
  'a[\u0302\u0306\u0308\u0307\u0324]',
  'e[\u0306\u0303]',
  'i\u0306',
  'o[\u0302\u0306]',
  'u[\u0324\u0323\u0306\u0302]',
  'y\u0306',
  'n\u0331',
  'oo[\u035e\u035d]|o[\u035e\u035d]o|ou|oi|ch|t\u035fh|_[ae]_',
  '[bdfhjklmnrstvzN]|[gpw](?!h)|y(?=[aeiou_\u2019])',
  '[\u2032\u02ca\u2019-]',
];
const RESPELLING = new RegExp(`^(?:(?:${SYMBOLS.join('|')})(?![\u0300-\u036f]))+$`, 'u');
const RESPELLING_MARK = /[\u0300-\u036f\u2032\u02ca\u2035\u2019_?/-]/u;

function pronunciationText(html: string): string {
  const $ = load(html, null, false);
  $('i').replaceWith((_, italic) => `_${$(italic).text()}_`);
  return $.text().normalize('NFD').trim();
}

function respellings(pronunciation: string): string[] {
  const words = pronunciation
    .replace(/(?<![^\s([])_[^_]*_(?=[\s.,;:)\]]|$)/gu, ' ')
    .replace(/\bsee\b[^;)]*/giu, ' ')
    .split(/[\s().;,:[\]]+/u)
    .filter((word) => /[\p{L}?]/u.test(word));
  return words.filter((word) => word !== '?' && (words.length === 1 || RESPELLING_MARK.test(word)));
}

function heldPronunciations(): string[] {
  return readFileSync(HOLDS, 'utf8')
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      const hold: unknown = JSON.parse(line);
      return hold !== null &&
        typeof hold === 'object' &&
        'pronunciations' in hold &&
        Array.isArray(hold.pronunciations)
        ? hold.pronunciations.map(String)
        : [];
    });
}

test("every respelling uses the symbols of the book's own key", () => {
  const outside = [...readDictionarySource()].flatMap(([key, html]) => {
    const $ = load(html, null, false);
    return $('.pr')
      .toArray()
      .flatMap((pr) => [$(pr).html() ?? '', $(pr).attr('data-full') ?? ''])
      .map(pronunciationText)
      .filter((text) => respellings(text).some((word) => !RESPELLING.test(word)))
      .map((text) => `${key} ${text}`);
  });
  expect(outside.toSorted()).toEqual(
    heldPronunciations()
      .map((text) => text.normalize('NFD'))
      .toSorted()
  );
}, 60_000);
