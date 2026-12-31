import { readFileSync } from 'node:fs';
import * as cheerio from 'cheerio';
import type { CheerioOptions } from 'cheerio';
import {
  type DictionaryEntry,
  type HeaderPart,
  type Homograph,
  LATER_TITLE,
  type LexicalBlock,
} from '../app/lib/types';
import { LATER_ADDITIONS_FILE } from './dictionary-source';
import { textNodes } from './source-dom';

const MARKED_CATEGORIES = new Set(['wordnet', 'gcide-editor', 'later-unattributed', 'noah-editor']);
const LOAD_OPTIONS: CheerioOptions = {
  xml: { xmlMode: false, recognizeSelfClosing: true, encodeEntities: 'utf8' },
};

export interface Occurrence {
  index: number;
  count: number;
  before: string;
  after: string;
}

interface LaterAddition {
  scope: 'entry' | 'span';
  text: string | null;
  owner: string | null;
  occurrence?: Occurrence;
}

type Field = { path: string } & (
  | { html: string; write: (html: string) => void }
  | { text: string; flag: () => void }
);

function occurrenceOf(value: unknown): Occurrence | undefined {
  if (
    value !== null &&
    typeof value === 'object' &&
    'index' in value &&
    typeof value.index === 'number' &&
    'count' in value &&
    typeof value.count === 'number' &&
    'before' in value &&
    typeof value.before === 'string' &&
    'after' in value &&
    typeof value.after === 'string'
  )
    return { index: value.index, count: value.count, before: value.before, after: value.after };
}

export function readLaterAdditions(
  include = (row: { category: string; later: boolean }) =>
    MARKED_CATEGORIES.has(row.category) && !row.later
): Map<string, LaterAddition[]> {
  const rows = new Map<string, LaterAddition[]>();
  for (const line of readFileSync(LATER_ADDITIONS_FILE, 'utf8').split('\n')) {
    if (!line) continue;
    const row: unknown = JSON.parse(line);
    if (
      row === null ||
      typeof row !== 'object' ||
      !('key' in row && typeof row.key === 'string') ||
      !('category' in row && typeof row.category === 'string') ||
      !('scope' in row && (row.scope === 'entry' || row.scope === 'span')) ||
      !include({ category: row.category, later: 'later' in row })
    )
      continue;
    const text = 'text' in row && typeof row.text === 'string' ? row.text : null;
    const owner = 'owner' in row && typeof row.owner === 'string' ? row.owner : null;
    const occurrence = 'occurrence' in row ? occurrenceOf(row.occurrence) : undefined;
    rows.set(row.key, [
      ...(rows.get(row.key) ?? []),
      { scope: row.scope, text, owner, ...(occurrence && { occurrence }) },
    ]);
  }
  return rows;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function* blockFields(blocks: ReadonlyArray<LexicalBlock>, path: string): Generator<Field> {
  for (const [index, block] of blocks.filter(({ kind }) => kind !== 'figure').entries()) {
    const at = `${path}/${index}`;
    if (block.kind === 'sense')
      yield { path: `${at}/number`, text: block.number, flag: () => (block.numberLater = true) };
    if ('html' in block) yield { path: at, html: block.html, write: (html) => (block.html = html) };
    if (block.kind === 'quotation')
      for (const [author, text] of block.authors.entries())
        yield {
          path: `${at}/authors/${author}`,
          html: escapeHtml(text),
          write: (html) => (block.authorsHtml = { ...block.authorsHtml, [author]: html }),
        };
    if (block.kind === 'compound')
      yield { path: at, html: block.headwordHtml, write: (html) => (block.headwordHtml = html) };
    if ('content' in block) yield* blockFields(block.content, `${at}/content`);
  }
}

function* entryFields(entry: DictionaryEntry): Generator<Field> {
  for (const [index, homograph] of entry.homographs.entries()) {
    for (const [part, header] of homograph.header.entries())
      yield {
        path: `/homographs/${index}/header/${part}`,
        html: 'text' in header ? escapeHtml(header.text) : header.html,
        write: (html) => (header.html = html),
      };
    yield* blockFields(homograph.content, `/homographs/${index}/content`);
  }
}

function load(html: string) {
  const $ = cheerio.load(html, LOAD_OPTIONS, false);
  const nodes = textNodes($.root().toArray());
  return { $, nodes, text: nodes.map(({ data }) => data).join('') };
}

function locate(text: string, exact: string, occurrence?: Occurrence): number | undefined {
  const starts: number[] = [];
  for (let at = text.indexOf(exact); at !== -1; at = text.indexOf(exact, at + 1)) starts.push(at);
  if (!occurrence) return starts.length === 1 ? starts[0] : undefined;
  const fits = starts.filter(
    (at) =>
      text.slice(0, at).endsWith(occurrence.before) &&
      text.startsWith(occurrence.after, at + exact.length)
  );
  return fits.length === 1
    ? fits[0]
    : starts.length === occurrence.count
      ? starts[occurrence.index]
      : undefined;
}

export function markLaterAdditions(
  entry: DictionaryEntry,
  rows: ReadonlyArray<LaterAddition>
): LaterAddition[] {
  if (rows.some((row) => row.scope === 'entry')) entry.later = true;
  const spans = rows.filter((row) => row.scope === 'span');
  if (!spans.length) return [];
  const fields = new Map([...entryFields(entry)].map((field) => [field.path, field]));
  const loaded = new Map<string, ReturnType<typeof load> & { ranges: Array<[number, number]> }>();
  const unplaced = spans.filter(({ owner, text, occurrence }) => {
    const field = fields.get(owner ?? '');
    if (!field || !text) return true;
    if ('flag' in field) {
      if (field.text === text) field.flag();
      return field.text !== text;
    }
    const own = loaded.get(field.path) ?? { ...load(field.html), ranges: [] };
    loaded.set(field.path, own);
    const at = locate(own.text, text, occurrence);
    if (at !== undefined) own.ranges.push([at, at + text.length]);
    return at === undefined;
  });
  for (const [path, { $, nodes, ranges }] of loaded) {
    const field = fields.get(path);
    if (!field || !('write' in field) || !ranges.length) continue;
    const runs = ranges
      .sort(([a], [b]) => a - b)
      .reduce<Array<[number, number]>>((merged, [from, to]) => {
        const previous = merged.at(-1);
        if (previous && from <= previous[1]) previous[1] = Math.max(previous[1], to);
        else merged.push([from, to]);
        return merged;
      }, []);
    let start = 0;
    for (const node of nodes) {
      const end = start + node.data.length;
      let html = '';
      let cursor = 0;
      for (const [from, to] of runs.filter(([from, to]) => from < end && to > start)) {
        const [cut, stop] = [Math.max(from, start) - start, Math.min(to, end) - start];
        html += `${escapeHtml(node.data.slice(cursor, cut))}<span class="later" title="${LATER_TITLE}">${escapeHtml(node.data.slice(cut, stop))}</span>`;
        cursor = stop;
      }
      if (cursor) $(node).replaceWith(html + escapeHtml(node.data.slice(cursor)));
      start = end;
    }
    field.write($.html());
  }
  return unplaced;
}

/** What is left of some HTML without the words that are marked in it. */
export function printedHtml(html: string): string {
  if (!html.includes('class="later"')) return html;
  const $ = cheerio.load(html, LOAD_OPTIONS, false);
  for (const later of $('.later').toArray()) {
    let removed = $(later);
    while (removed.parent().length && removed.parent().text() === removed.text())
      removed = removed.parent();
    removed.remove();
  }
  return $.text().trim() && $.html().replace(/(\s)((?:<[^>]*>)*)\s+/g, '$1$2');
}

function printedBlocks(blocks: ReadonlyArray<LexicalBlock>): LexicalBlock[] {
  return blocks.flatMap((block): LexicalBlock[] => {
    if (block.kind === 'figure') return [block];
    if (block.kind === 'compound') {
      const headwordHtml = printedHtml(block.headwordHtml);
      const content = printedBlocks(block.content);
      if (!headwordHtml) return content;
      const isLater = isOnlyLater(block.headwordHtml, headwordHtml);
      const headwords = block.headwords.filter((name) => !isLater(name));
      return [{ ...block, headwords, headwordHtml, content }];
    }
    if ('content' in block) {
      const content = printedBlocks(block.content);
      if (block.kind === 'sense' && block.numberLater) return content;
      return content.length ? [{ ...block, content }] : [];
    }
    const html = printedHtml(block.html);
    if (!html) return [];
    if (block.kind !== 'quotation' || !block.authorsHtml) return [{ ...block, html }];
    const { authors: written, authorsHtml: marked } = block;
    const authors = written
      .map((author, i) => printedHtml(marked[i] ?? escapeHtml(author)))
      .filter(Boolean);
    return [
      {
        ...block,
        html,
        authors: authors.map(textOf),
        authorsHtml: Object.fromEntries(authors.entries()),
      },
    ];
  });
}

const textOf = (html: string) => load(html).text;

function printedHeader(parts: ReadonlyArray<HeaderPart>): HeaderPart[] {
  return parts.flatMap((part): HeaderPart[] => {
    if (!part.html) return [part];
    const html = printedHtml(part.html);
    if (!html) return [];
    return ['text' in part ? { ...part, html, text: textOf(html).trim() } : { ...part, html }];
  });
}

function printedHomograph(homograph: Homograph): Homograph {
  const header = printedHeader(homograph.header);
  const texts = (kind: HeaderPart['kind']) =>
    header.flatMap((part) =>
      part.kind === kind && 'text' in part ? part.text.replace(/^‖\s*/, '') : []
    );
  const [headword = '', ...alternateHeadwords] = texts('headword');
  const isLabeled = homograph.header.some(({ kind }) => kind === 'partOfSpeech');
  const [partOfSpeech = isLabeled ? null : homograph.partOfSpeech] = texts('partOfSpeech');
  const content = printedBlocks(homograph.content);
  return { ...homograph, headword, alternateHeadwords, partOfSpeech, header, content };
}

const lettersOf = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]/g, '');

/** Tells which names some HTML has only in the words that `printed` is without. */
function isOnlyLater(html: string, printed: string): (name: string) => boolean {
  const all = lettersOf(html);
  const left = lettersOf(printed);
  return (name) => all.includes(lettersOf(name)) && !left.includes(lettersOf(name));
}

/**
 * The key that a printed headword would have. The hyphens between its syllables are left out, but not
 * one between two of the same vowel, or any if the later spelling also has one.
 */
function printedKey({ key }: DictionaryEntry, headword: string): string {
  const name = headword.replace(/[′ˊ]/g, '').replaceAll('’', "'");
  if (key.includes('-')) return name;
  return name.replace(/([aeiou])-(?=\1)|-/g, (hyphen, vowel) => (vowel ? hyphen : ''));
}

/**
 * An entry as the book printed it, without what is marked as later, or nothing if all of it is. A key
 * that is a later spelling gives way to the printed one. `isLater` tells which names are gone.
 */
export function printedEntry(
  entry: DictionaryEntry
): { entry: DictionaryEntry; isLater: (name: string) => boolean } | undefined {
  const homographs = entry.homographs
    .map(printedHomograph)
    .filter(({ header }) => header.length > 0);
  if (entry.later || !homographs.length) return undefined;
  const isLater = isOnlyLater(JSON.stringify(entry.homographs), JSON.stringify(homographs));
  const key = isLater(entry.key) ? printedKey(entry, homographs[0].headword) : entry.key;
  return { entry: { ...entry, key, homographs }, isLater };
}
