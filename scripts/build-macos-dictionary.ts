import { Database } from 'bun:sqlite';
import { existsSync, mkdirSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import * as cheerio from 'cheerio';
import { type AnyNode, hasChildren, isText, type Text } from 'domhandler';
import { LONGEST_AUTHOR } from '../app/(dictionary)/format';
import { escapeHtml } from '../app/(dictionary)/text';
import { normalizeLookup } from '../app/lib/lookup';
import { guideHtml, partHtml, readGuide } from '../app/lib/pronunciation-guide';
import {
  type CompoundForm,
  type DictionaryEntry,
  type HeaderPart,
  LATER_TITLE,
  type LexicalBlock,
} from '../app/lib/types';
import { readDictionarySource, sourceFingerprint } from './dictionary-source';
import { entryAliases } from './entry-aliases';
import { decodeEntryKey } from './entry-references';
import { abbreviateSpeech, italicizeLetters, markLanguages } from './notation';
import { INSIDE_SENTENCE } from './text-chunks';

const ROOT = join(import.meta.dir, '..');
/** The elements that start on a new line, as macos-dictionary.css shows them. */
const PARAGRAPH = 'div:not(.compound > .etymology, .compound > .forms), blockquote, figure, table';
const OUTPUT = join(ROOT, 'build', 'macos');
const BUNDLE_ID = 'org.websters1913.dictionary';
const DB_FILE = join(ROOT, 'app', 'data', 'dictionary.db');
const META_FILE = join(ROOT, 'app', 'data', 'dictionary.build-meta.json');

function textNodes(nodes: ReadonlyArray<AnyNode>): Text[] {
  return nodes.flatMap((node) =>
    isText(node)
      ? node.data.trim()
        ? node
        : []
      : hasChildren(node)
        ? textNodes(node.children)
        : []
  );
}

/** Marks the writers' names, and the paragraphs that end in one. */
function markAuthors($: cheerio.CheerioAPI, texts: ReadonlyArray<Text>): void {
  $('.rj, .au, .qau').each((_, element) => {
    const name = $(element);
    const [first] = textNodes([element]);
    if (!first || name.closest('.author').length > 0) return;
    const start = texts.indexOf(first);
    const before = texts[start - 1];
    if (
      name.is('.au') &&
      before &&
      INSIDE_SENTENCE.test(before.data) &&
      !$(before).parent().is('.pos')
    )
      return;
    name.addClass('author');
    const next = texts[start + textNodes([element]).length];
    const paragraph = name.closest(PARAGRAPH);
    if (name.text().length > LONGEST_AUTHOR || (next && $(next).closest(PARAGRAPH).is(paragraph)))
      return;
    name.wrap('<span class="at-edge"></span>');
    let line: AnyNode[] = [];
    for (const node of paragraph.contents()) {
      if ($(node).is(PARAGRAPH)) line = [];
      else line.push(node);
      if ($(node).find(element).length > 0) break;
    }
    $(line).wrapAll('<div class="attributed"></div>');
  });
}

/** Marks the first and last word of each run of text added after 1913. */
function markAdditions($: cheerio.CheerioAPI, texts: ReadonlyArray<Text>): void {
  const later = texts.map((node) => $(node).closest('.later').length > 0);
  for (const [index, node] of texts.entries()) {
    const starts = later[index] && !later[index - 1];
    const ends = later[index] && !later[index + 1];
    if (!starts && !ends) continue;
    const words = node.data.split(/(\s+)/);
    const first = words[0] ? 0 : 2;
    const last = words.length - (words.at(-1) ? 1 : 3);
    $(node).replaceWith(
      words
        .map((word, at) => {
          const corners = [starts && at === first && 'added', ends && at === last && 'added-end'];
          const names = corners.filter(Boolean).join(' ');
          return names ? `<span class="${names}">${escapeHtml(word)}</span>` : escapeHtml(word);
        })
        .join('')
    );
  }
}

function renderHeader(parts: ReadonlyArray<HeaderPart>): string {
  return parts
    .map((part, index) => {
      const value = 'text' in part ? part.text : part.html;
      const space = index > 0 && !/^[,.;:!?)]/.test(value) ? ' ' : '';
      if ('text' in part) {
        const tag = part.kind === 'headword' ? 'h2' : 'span';
        return `${space}<${tag} class="${part.kind}">${part.html ?? escapeHtml(part.text)}</${tag}>`;
      }
      const tag = part.kind === 'forms' ? 'div' : 'span';
      return `${space}<${tag} class="${part.kind}">${part.html}</${tag}>`;
    })
    .join('');
}

function needsLeadingSpace(block: LexicalBlock | undefined): boolean {
  return Boolean(block && (!('html' in block) || !/^[\s,.;:!?)]/.test(block.html)));
}

function renderContent(content: ReadonlyArray<LexicalBlock>): string {
  return content
    .map((block, index) => {
      if (block.kind === 'sense')
        return `<div class="sense" style="--number-length: ${block.number.length}"${block.id ? ` id="${escapeHtml(block.id)}"` : ''}><div class="number${block.numberLater ? ` later" title="${LATER_TITLE}` : ''}">${/[a-z]/.test(block.number) ? block.number.replace(/[a-z]/, '<em>$&</em>') : `<strong>${block.number}</strong>`}</div> <div>${renderContent(block.content)}</div></div>`;
      if (block.kind === 'compound') return renderCompound(block);
      if (block.kind === 'section')
        return `<div class="section">${renderContent(block.content)}</div>`;
      if (block.kind === 'quotation')
        return `<blockquote class="q">${block.html}${block.authors.length ? ` <span class="rj">${block.authors.map((author, i) => block.authorsHtml?.[i] ?? escapeHtml(author)).join(' ')}</span>` : ''}</blockquote>`;
      if (block.kind === 'figure')
        return `<figure${block.wide ? ' class="wide"' : ''}>${block.html}</figure>`;
      if (block.kind === 'etymology')
        return `<div class="etymology">${markLanguages(block.html)}</div>`;
      if (['forms', 'note', 'synonyms', 'usage'].includes(block.kind))
        return `<div class="${block.kind}">${block.html}</div>`;
      const separator = block.kind === 'label' && needsLeadingSpace(content[index + 1]) ? ' ' : '';
      return `<span class="${block.kind}">${block.html}</span>${separator}`;
    })
    .join('');
}

function renderCompound({ id, headwordHtml, content }: CompoundForm): string {
  const start = content.findIndex((block) => block.kind !== 'figure' || block.wide);
  const text = content.slice(start);
  return `<div class="compound"${id ? ` id="${escapeHtml(id)}"` : ''}>${renderContent(content.slice(0, start))}<strong>${headwordHtml}</strong>${needsLeadingSpace(text[0]) ? ' ' : ''}${renderContent(text)}</div>`;
}

/** Points links to the guide, and pictures, to their places in the bundle. */
function placeInBundle($: cheerio.CheerioAPI, shown?: string): void {
  $('a[href^="/pronunciation#"]').attr('href', (_, href) => {
    const part = href.split('#')[1];
    return `x-dictionary:r:guide${part === shown ? '' : `-${part}`}:${BUNDLE_ID}`;
  });
  $('img[src^="/illustrations/"]').attr('src', (_, src) => src.slice(1));
}

/** The guide to pronunciation as one entry, and each part that a link can name as another. */
function renderGuide(): string[] {
  const entry = (html: string, part?: string) => {
    const $ = cheerio.load(html, {}, false);
    placeInBundle($, part);
    $('[id]').removeAttr('id');
    return `<d:entry id="guide${part ? `-${part}` : ''}" d:title="Guide to Pronunciation">${$.xml()}</d:entry>`;
  };
  return [
    entry(`<main class="guide">${guideHtml()}</main>`),
    ...readGuide().flatMap((part) =>
      part.id ? entry(`<div class="guide">${partHtml(part)}</div>`, part.id) : []
    ),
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
  const html = entry.homographs
    .map(
      ({ id, header, content }) =>
        `<div class="homograph"${id ? ` id="${escapeHtml(id)}"` : ''}><div class="header">${renderHeader(header)}</div> ${renderContent(content)}</div>`
    )
    .join('');
  const $ = cheerio.load(italicizeLetters(html), {}, false);
  if (entry.later) $('.homograph').addClass('later').attr('title', LATER_TITLE);
  $('.pr-full').each((_, element) => {
    $(element).parent().attr('title', $(element).text());
    $(element).remove();
  });
  $('a[href^="/entry/"]').attr('href', (_, href) => {
    const slug = decodeURIComponent(href.slice('/entry/'.length).split('#')[0]);
    const target =
      entryIds.get(slug) ?? entryIds.get(normalizeLookup(slug.replaceAll('_', ' '))) ?? null;
    return target && `x-dictionary:r:${target}:${BUNDLE_ID}`;
  });
  $('[id]').attr('id', (_, id) => `${entryId}-${Buffer.from(id).toString('hex')}`);
  $(':is(div, em, span, strong):empty').remove();
  for (const node of textNodes($('.pos, .partOfSpeech').toArray()))
    node.data = abbreviateSpeech(node.data);
  $('math').attr('xmlns', 'http://www.w3.org/1998/Math/MathML');
  $('span:has(div, table, pre, blockquote)').each((_, element) => {
    element.tagName = 'div';
  });
  placeInBundle($);
  $('.homograph').each((_, homograph) => {
    const texts = textNodes([homograph]);
    markAuthors($, texts);
    markAdditions($, texts);
  });
  return `<d:entry id="${entryId}" d:title="${escapeHtml(entry.key)}">${indexes}${$.xml()}</d:entry>`;
}

function main(): void {
  if (!existsSync(DB_FILE) || !existsSync(META_FILE))
    throw new Error('Build the database before exporting the macOS dictionary.');
  const metadata: unknown = JSON.parse(readFileSync(META_FILE, 'utf8'));
  if (
    metadata === null ||
    typeof metadata !== 'object' ||
    !('errorCount' in metadata) ||
    metadata.errorCount !== 0 ||
    !('sourceHash' in metadata) ||
    metadata.sourceHash !== sourceFingerprint()
  )
    throw new Error(
      'Database is incomplete or stale; rebuild it before exporting the macOS dictionary.'
    );
  const db = new Database(DB_FILE, { readonly: true });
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
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<d:dictionary xmlns="http://www.w3.org/1999/xhtml" xmlns:d="http://www.apple.com/DTDs/DictionaryService-1.0.rng">\n${parsedEntries.map((entry) => renderDictionaryEntry(entry, termsByKey.get(entry.key) ?? [], entryIds.get(entry.slug) ?? '', entryIds)).join('\n')}\n${renderGuide().join('\n')}\n</d:dictionary>\n`;
  mkdirSync(OUTPUT, { recursive: true });
  writeFileSync(join(OUTPUT, 'Webster1913.xml'), xml);
  const styles = ['scripts/macos-dictionary.css', 'app/pronunciation/guide.css'];
  writeFileSync(
    join(OUTPUT, 'Webster1913.css'),
    styles.map((path) => readFileSync(join(ROOT, path), 'utf8')).join('\n')
  );
  writeFileSync(
    join(OUTPUT, 'Webster1913.plist'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>CFBundleDevelopmentRegion</key><string>English</string><key>CFBundleDisplayName</key><string>Webster's 1913 Dictionary</string><key>CFBundleIdentifier</key><string>${BUNDLE_ID}</string><key>CFBundleName</key><string>Webster's 1913 Dictionary</string><key>CFBundleShortVersionString</key><string>1.0</string><key>DCSDictionaryFrontMatterReferenceID</key><string>guide</string><key>DCSDictionaryManufacturerName</key><string>Webster's 1913 Dictionary</string></dict></plist>\n`
  );
  cpSync(join(ROOT, 'public', 'illustrations'), join(OUTPUT, 'OtherResources', 'illustrations'), {
    recursive: true,
  });
  cpSync(join(ROOT, 'LICENSE'), join(OUTPUT, 'OtherResources', 'LICENSE'));
  const fonts = join(OUTPUT, 'OtherResources', 'fonts');
  mkdirSync(fonts, { recursive: true });
  for (const name of [
    'OldStandard-Regular.woff2',
    'OldStandard-Italic.woff2',
    'OldStandard-BoldItalic.woff2',
    'OldStandard-OFL.txt',
    'Besley-ExtraBold.woff2',
    'Besley-OFL.txt',
    'Noto-OFL.txt',
  ])
    cpSync(join(ROOT, 'app', 'fonts', name), join(fonts, name));
  db.close();
  console.log(`Wrote ${parsedEntries.length} entries to ${OUTPUT}`);
}

if (import.meta.main) main();
