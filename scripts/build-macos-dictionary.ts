import { Database } from 'bun:sqlite';
import { mkdirSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import * as cheerio from 'cheerio';
import { tieSuffixes } from '../app/(dictionary)/format';
import { escapeHtml } from '../app/(dictionary)/format';
import { normalizeLookup } from '../app/lib/lookup';
import { abbreviateSpeech } from '../app/lib/part-of-speech';
import { numberedParts, readFrontMatter } from '../app/lib/printed-blocks';
import { guideHtml, partHtml, readGuide } from '../app/lib/pronunciation-guide';
import type { DictionaryEntry } from '../app/lib/types';
import { version } from '../package.json';
import {
  DATABASE_FILE,
  databaseFingerprint,
  readDictionarySource,
  sourceFingerprint,
} from './dictionary-source';
import { entryAliases } from './entry-aliases';
import { markAdditions, printedText, renderEntry } from './entry-html';
import { decodeEntryKey } from './entry-references';

const ROOT = join(import.meta.dir, '..');
const OUTPUT = join(ROOT, 'build', 'macos');
const BUNDLE_ID = 'org.websters1913.dictionary';

function wordAddress(slug: string, entryIds: ReadonlyMap<string, string>): string | null {
  const target = entryIds.get(slug) ?? entryIds.get(normalizeLookup(slug.replaceAll('_', ' ')));
  return target ? `x-dictionary:r:${target}:${BUNDLE_ID}` : null;
}

/**
 * Points links to the pages outside the words, and pictures, to their places in the bundle, where
 * the parts of a page without a number have no place of their own. The pictures by subject are not in
 * the bundle, so the contents page leaves them out, and the words that lead to them are plain.
 */
function placeInBundle($: cheerio.CheerioAPI): void {
  $('.contents dl > div:has(a[href^="#/illustrations"])').remove();
  $('a[href^="#/illustrations"]').each((_, link) => void $(link).replaceWith($(link).contents()));
  $('a[href^="/pronunciation"], a[href^="#/"]').attr('href', (_, href) => {
    const page = href
      .replace('/pronunciation', 'guide')
      .replace('#/', '')
      .replace(/\/\D.*/, '')
      .replace(/[#/]/, '-');
    return `x-dictionary:r:${page}:${BUNDLE_ID}`;
  });
  $('img[src^="/illustrations/"]').attr('src', (_, src) => src.slice(1));
}

/**
 * The guide to pronunciation, the sections before the entries, and each part of them that a link can
 * name. A part's link to itself leads to the whole that it belongs to.
 */
function renderPages(entryIds: ReadonlyMap<string, string>): string[] {
  const page = (id: string, title: string, html: string, whole = id) => {
    const $ = cheerio.load(tieSuffixes(html), {}, false);
    placeInBundle($);
    $('a[href^="/entry/"]').attr('href', (_, href) =>
      wordAddress(href.slice('/entry/'.length), entryIds)
    );
    $(`a[href="x-dictionary:r:${id}:${BUNDLE_ID}"]`).attr(
      'href',
      `x-dictionary:r:${whole}:${BUNDLE_ID}`
    );
    $('[id]').removeAttr('id');
    markAdditions($, printedText($.root().toArray()));
    return `<d:entry id="${id}" d:title="${escapeHtml(title)}">${$.xml()}</d:entry>`;
  };
  const guide = 'Guide to Pronunciation';
  return [
    page('guide', guide, `<main class="guide">${guideHtml()}</main>`),
    ...readGuide().flatMap((part) =>
      part.id
        ? page(`guide-${part.id}`, guide, `<div class="guide">${partHtml(part)}</div>`, 'guide')
        : []
    ),
    ...readFrontMatter().flatMap(({ id, title, blocks: [heading, ...blocks] }) => {
      const places = blocks.map((block) => (block.id ? '</section><section>' : '') + block.html);
      return [
        page(
          id,
          title,
          `<main class="guide${id === 'contents' ? ' contents' : ''}">${heading.html}<section>${places.join('')}</section></main>`
        ),
        ...Array.from(numberedParts(blocks), ([part, html]) =>
          page(part.replace('/', '-'), title, `<div class="guide">${html}</div>`, id)
        ),
      ];
    }),
  ];
}

export function renderDictionaryEntry(
  entry: DictionaryEntry,
  terms: ReadonlyArray<string>,
  entryId: string,
  entryIds: ReadonlyMap<string, string>
): string {
  const indexes = [...new Set([entry.key, ...terms])]
    .sort()
    .map((term) => `<d:index d:value="${escapeHtml(term)}" d:title="${escapeHtml(entry.key)}"/>`)
    .join('');
  const $ = renderEntry(entry, (slug) => wordAddress(slug, entryIds), abbreviateSpeech);
  $('[id]').attr('id', (_, id) => `${entryId}-${Buffer.from(id).toString('hex')}`);
  placeInBundle($);
  return `<d:entry id="${entryId}" d:title="${escapeHtml(entry.key)}">${indexes}${$.xml()}</d:entry>`;
}

async function main(): Promise<void> {
  if (databaseFingerprint() !== (await sourceFingerprint()))
    throw new Error('Build the database before exporting the macOS dictionary.');
  const db = new Database(DATABASE_FILE, { readonly: true });
  const entries = db.query('SELECT key, slug, data FROM entries ORDER BY key').all();
  const aliases = db
    .query(
      'SELECT aliases.normalized_key, key, slug FROM aliases JOIN entries USING (key) ORDER BY aliases.normalized_key'
    )
    .all();
  const parsedEntries: DictionaryEntry[] = [];
  /** By slug, and by each other spelling that an entry answers to. */
  const entryIds = new Map<string, string>();
  for (const [index, row] of entries.entries()) {
    if (
      row === null ||
      typeof row !== 'object' ||
      !('key' in row) ||
      typeof row.key !== 'string' ||
      !('slug' in row) ||
      typeof row.slug !== 'string' ||
      !('data' in row) ||
      typeof row.data !== 'string'
    )
      throw new Error('Invalid dictionary database entry.');
    parsedEntries.push(JSON.parse(row.data));
    entryIds.set(row.slug, `e${index + 1}`);
  }
  const termsByKey = new Map<string, string[]>();
  for (const row of aliases) {
    if (
      row === null ||
      typeof row !== 'object' ||
      !('key' in row) ||
      typeof row.key !== 'string' ||
      !('slug' in row) ||
      typeof row.slug !== 'string' ||
      !('normalized_key' in row) ||
      typeof row.normalized_key !== 'string'
    )
      throw new Error('Invalid dictionary database alias.');
    const id = entryIds.get(row.slug);
    if (id && !entryIds.has(row.normalized_key)) entryIds.set(row.normalized_key, id);
    const terms = termsByKey.get(row.key) ?? [];
    terms.push(row.normalized_key);
    termsByKey.set(row.key, terms);
  }
  for (const [rawKey, html] of readDictionarySource()) {
    const key = decodeEntryKey(rawKey);
    const terms = termsByKey.get(key) ?? [];
    terms.push(...entryAliases(key, html).names.map(normalizeLookup));
    termsByKey.set(key, terms);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<d:dictionary xmlns="http://www.w3.org/1999/xhtml" xmlns:d="http://www.apple.com/DTDs/DictionaryService-1.0.rng">\n${parsedEntries.map((entry) => renderDictionaryEntry(entry, termsByKey.get(entry.key) ?? [], entryIds.get(entry.slug) ?? '', entryIds)).join('\n')}\n${renderPages(entryIds).join('\n')}\n</d:dictionary>\n`;
  mkdirSync(OUTPUT, { recursive: true });
  writeFileSync(join(OUTPUT, 'Webster1913.xml'), xml);
  const styles = [
    'app/entry/entry.css',
    'app/type-samples.css',
    'scripts/macos-dictionary.css',
    'app/pronunciation/guide.css',
    'app/(dictionary)/contents.css',
  ];
  writeFileSync(
    join(OUTPUT, 'Webster1913.css'),
    styles.map((path) => readFileSync(join(ROOT, path), 'utf8')).join('\n')
  );
  writeFileSync(
    join(OUTPUT, 'Webster1913.plist'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>CFBundleDevelopmentRegion</key><string>English</string><key>CFBundleDisplayName</key><string>Webster's 1913 Dictionary</string><key>CFBundleIdentifier</key><string>${BUNDLE_ID}</string><key>CFBundleName</key><string>Webster's 1913 Dictionary</string><key>CFBundleShortVersionString</key><string>${version}</string><key>DCSDictionaryFrontMatterReferenceID</key><string>contents</string><key>DCSDictionaryManufacturerName</key><string>Webster's 1913 Dictionary</string></dict></plist>\n`
  );
  cpSync(join(ROOT, 'public', 'illustrations'), join(OUTPUT, 'OtherResources', 'illustrations'), {
    recursive: true,
  });
  cpSync(join(ROOT, 'LICENSE'), join(OUTPUT, 'OtherResources', 'LICENSE'));
  cpSync(join(ROOT, 'app', 'fonts'), join(OUTPUT, 'OtherResources', 'fonts'), { recursive: true });
  db.close();
  console.log(`Wrote ${parsedEntries.length} entries to ${OUTPUT}`);
}

if (import.meta.main) await main();
