import { test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as cheerio from 'cheerio';
import type { DictionaryEntry, LexicalBlock } from '../app/lib/types';
import { parseEntry } from './build-db';
import { readDictionarySource } from './dictionary-source';
import { markLaterAdditions, readLaterAdditions } from './later-additions';

const entities: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

function normalize(text: string): string {
  const plain = text
    .replace(/<\/?su[bp]>/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, decimal: string) => String.fromCodePoint(Number(decimal)))
    .replace(/&(\w+);/g, (entity, name: string) => entities[name] ?? entity);
  const words = plain
    .normalize('NFKD')
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .match(/[\p{L}\p{N}]+/gu);
  return ` ${(words ?? []).join(' ')} `;
}

const reportRows = (file: string) =>
  readFileSync(join(import.meta.dir, '..', 'reports', file), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line): unknown => JSON.parse(line));

function heldOwners(): Set<string> {
  const held = new Set<string>();
  for (const hold of reportRows('dictionary-audit-holds.jsonl'))
    if (hold !== null && typeof hold === 'object' && 'rows' in hold && Array.isArray(hold.rows))
      for (const row of hold.rows)
        if (
          row !== null &&
          typeof row === 'object' &&
          'key' in row &&
          typeof row.key === 'string' &&
          'owner' in row &&
          (typeof row.owner === 'string' || row.owner === null)
        )
          held.add(`${row.key}\n${row.owner ?? ''}`);
  return held;
}

function markedEntries(include?: Parameters<typeof readLaterAdditions>[0]) {
  const source = readDictionarySource();
  return [...readLaterAdditions(include)].map(([key, rows]) => {
    const html = source.get(key);
    const entry = html === undefined ? undefined : parseEntry(key, html);
    return { key, entry, unplaced: entry ? markLaterAdditions(entry, rows) : rows };
  });
}

test('every span row places at its exact text in its owner', () => {
  const held = heldOwners();
  const failures = markedEntries(() => true).flatMap(({ key, entry, unplaced }) =>
    (entry ? unplaced : [{ owner: 'the record', text: 'its entry' }])
      .filter(({ owner }) => !held.has(`${key}\n${owner ?? ''}`))
      .map(({ owner, text }) => `${key} ${owner}: ${JSON.stringify(text)}`)
  );
  if (failures.length)
    throw new Error(`${failures.length} rows place nowhere:\n${failures.slice(0, 40).join('\n')}`);
});

const DEFECTS: Array<[string, RegExp, RegExp]> = [
  ['empty brackets', /[([]\s*$/, /^\s*[)\]]/],
  ['space before punctuation', /\s$/, /^[,.;:)\]]/],
  ['space inside a bracket', /[([]$/, /^\s/],
  ['two separators', /[,;:]\s*$/, /^\s*[,;:.)\]]/],
  ['two periods', /\.\s*$/, /^\s*\./],
  ['opens with punctuation', /^\s*$/, /^\s*[,;:.)\]]/],
  ['ends open', /([,;:([]|\s(?:or|and))\s*$/, /^\s*$/],
];

function printedView(entry: DictionaryEntry) {
  let kept = '';
  const points: Array<{ at: number; owner: string }> = [];
  const remove = (owner: string) => {
    if (points.at(-1)?.at !== kept.length) points.push({ at: kept.length, owner });
  };
  const html = (value: string, owner: string) => {
    const $ = cheerio.load(value, null, false);
    $('span.later').replaceWith('\uE000');
    for (const [index, text] of $.text()
      .split(/\uE000+/)
      .entries()) {
      if (index) remove(owner);
      kept += text;
    }
  };
  const blocks = (list: ReadonlyArray<LexicalBlock>, path: string) => {
    for (const [index, block] of list.entries()) {
      const at = `${path}/${index}`;
      if (block.kind === 'sense')
        if (block.numberLater) remove(`${at}/number`);
        else kept += block.number;
      if (block.kind === 'quotation' && block.later) remove(at);
      else if (block.kind === 'quotation')
        kept += block.html.replace(/<[^>]*>/g, '') + block.authors.join('');
      else if ('html' in block) html(block.html, at);
      if (block.kind === 'compound') html(block.headwordHtml, at);
      if ('content' in block) blocks(block.content, `${at}/content`);
    }
  };
  for (const [index, homograph] of entry.homographs.entries()) {
    for (const [part, header] of homograph.header.entries()) {
      const owner = `/homographs/${index}/header/${part}`;
      if ('html' in header) html(header.html, owner);
      else if (header.later) remove(owner);
      else kept += header.text;
    }
    blocks(homograph.content, `/homographs/${index}/content`);
  }
  const collapse = (text: string) => text.replace(/\s+/g, ' ');
  const whole = collapse(kept);
  return points.map(({ at, owner }) => {
    const left = collapse(kept.slice(0, at));
    return { owner, left, right: whole.slice(left.length) };
  });
}

test('removing the marked later text leaves the printed punctuation', () => {
  const held = heldOwners();
  const failures = markedEntries().flatMap(({ key, entry }) =>
    !entry || entry.later
      ? []
      : printedView(entry).flatMap(({ owner, left, right }) =>
          DEFECTS.filter(([, before, after]) => before.test(left) && after.test(right))
            .filter(() => !held.has(`${key}\n${owner}`))
            .map(
              ([defect]) =>
                `${key} ${owner}: ${defect} in ${JSON.stringify(`${left.slice(-30)}|${right.slice(0, 30)}`)}`
            )
        )
  );
  if (failures.length)
    throw new Error(
      `${failures.length} removals leave a defect:\n${failures.slice(0, 40).join('\n')}`
    );
});

test('later text a restoration keeps has a register row', () => {
  const source = readDictionarySource();
  const registered = new Map<string, string[]>();
  for (const row of reportRows('dictionary-later-additions.jsonl')) {
    if (row === null || typeof row !== 'object' || !('key' in row) || typeof row.key !== 'string')
      continue;
    if ('text' in row && typeof row.text === 'string')
      registered.set(row.key, [...(registered.get(row.key) ?? []), row.text]);
  }
  const failures: string[] = [];
  for (const row of reportRows('dictionary-audit-restored-wording.jsonl')) {
    if (
      row === null ||
      typeof row !== 'object' ||
      !('key' in row) ||
      typeof row.key !== 'string' ||
      !('new' in row) ||
      typeof row.new !== 'string' ||
      !('laterTextKept' in row) ||
      !Array.isArray(row.laterTextKept) ||
      !source.get(row.key)?.includes(row.new)
    )
      continue;
    for (const text of row.laterTextKept) {
      const span = typeof text === 'string' ? normalize(text).replace(/ /g, '') : '';
      if (
        !normalize((registered.get(row.key) ?? []).join(' '))
          .replace(/ /g, '')
          .includes(span)
      )
        failures.push(`${row.key}: ${JSON.stringify(text)}`);
    }
  }
  if (failures.length)
    throw new Error(
      `${failures.length} kept later spans have no register row:\n${failures.join('\n')}`
    );
});

test('no marked row holds text of its 1913 Supplement entry', () => {
  const letters = (text: string) => normalize(text).replace(/ /g, '');
  const supplement = new Map<string, string[]>();
  for (const row of reportRows('gutenberg-1913-supplement.jsonl')) {
    if (row === null || typeof row !== 'object' || !('headings' in row) || !('text' in row))
      continue;
    const { headings, text } = row;
    if (!Array.isArray(headings) || typeof text !== 'string') continue;
    for (const heading of headings)
      if (typeof heading === 'string')
        supplement.set(letters(heading), [
          ...(supplement.get(letters(heading)) ?? []),
          normalize(text),
        ]);
  }
  const failures = [...readLaterAdditions()].flatMap(([key, rows]) =>
    rows.flatMap(({ owner, text }) => {
      const words = normalize(text ?? '');
      return words.trim().split(' ').length > 3 &&
        supplement.get(letters(key))?.some((entry) => entry.includes(words))
        ? [`${key} ${owner}: ${JSON.stringify(text)}`]
        : [];
    })
  );
  if (failures.length)
    throw new Error(
      `${failures.length} marked rows hold printed Supplement text:\n${failures.slice(0, 40).join('\n')}`
    );
});
