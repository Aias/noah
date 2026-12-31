import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import { readGuide } from '../app/lib/pronunciation-guide';
import type { DictionaryEntry, HeaderPart, Homograph, LexicalBlock } from '../app/lib/types.ts';
import { decodeEntryKey, phraseName, type EntryResolver } from './entry-references';
import { inlineHtml, parseContent } from './parse-content';
import { slugify } from './slug';
import { getHtml, getOuterHtml, getText, hasClass, isBr, isElement, isTag } from './source-dom';
import { loadPreprocessedDocument } from './source-preprocessing';

/** The rows of the table in § 277 of the guide to pronunciation, by the entries that they are for. */
const SYNOPSIS_ROWS = new Map(
  readGuide().flatMap(({ id, slugs = [] }) => slugs.map((slug) => [slug, id] as const))
);

function unwrapParenthesized(value: string): string {
  return value.trim().replace(/^\(/, '').replace(/\)$/, '');
}

function parseHomograph(
  $: cheerio.CheerioAPI,
  key: string,
  nodes: ReadonlyArray<AnyNode>,
  grouped: ReadonlySet<AnyNode>
): Homograph {
  const header: HeaderPart[] = [];
  const body: AnyNode[] = [];
  let inHeader = true;
  let skip = 0;
  for (const [index, node] of nodes.entries()) {
    const next = nodes.slice(index + 1).find((later) => later.type !== 'text' || later.data.trim());
    const after = nodes[index + 2];
    if (skip > 0) {
      skip--;
    } else if (isElement(node) && isTag(node, 'h2') && hasClass(node, 'hw')) {
      header.push({ kind: 'headword', text: getText($, node) });
      inHeader = true;
    } else if (inHeader && hasClass(node, 'pr')) {
      header.push({ kind: 'pronunciation', html: getHtml($, node).trim() });
    } else if (inHeader && hasClass(node, 'pos')) {
      header.push({ kind: 'partOfSpeech', text: getText($, node) });
    } else if (
      inHeader &&
      node.type === 'text' &&
      /^\s*,?\s*(?:but\s+)?(?:(?:often|sometimes|usually)\s+)?used as\s*$/i.test(node.data) &&
      hasClass(nodes[index + 1] ?? node, 'xex') &&
      /^sing\.?$/.test(getText($, nodes[index + 1])) &&
      after?.type === 'text' &&
      /^\s*\.?\s*with\s*$/.test(after.data) &&
      hasClass(nodes[index + 3] ?? node, 'plu')
    ) {
      header.push({
        kind: 'inline',
        html: nodes
          .slice(index, index + 4)
          .map((part) => getOuterHtml($, part))
          .join(''),
      });
      skip = 3;
    } else if (
      inHeader &&
      node.type === 'text' &&
      /^\s*[,;]?\s*\(\d+\)\s*$/.test(node.data) &&
      next &&
      hasClass(next, 'pos')
    ) {
      header.push({ kind: 'text', text: node.data.trim() });
    } else if (
      inHeader &&
      (hasClass(node, 'mark') || hasClass(node, 'au')) &&
      hasClass(
        nodes
          .slice(index + 1)
          .find((later) => later.type !== 'text' || /[^\s,;]/.test(later.data)) ?? node,
        'pos'
      )
    ) {
      header.push({ kind: 'inline', html: getOuterHtml($, node) });
    } else if (
      inHeader &&
      header.at(-1)?.kind === 'partOfSpeech' &&
      node.type === 'text' &&
      /^\s*of\s*$/.test(node.data) &&
      hasClass(nodes[index + 1] ?? node, 'er') &&
      after?.type === 'text' &&
      after.data.startsWith('.')
    ) {
      header.push({ kind: 'inline', html: `of ${getOuterHtml($, nodes[index + 1])}.` });
      after.data = after.data.slice(1);
      skip = 1;
    } else if (
      inHeader &&
      header.at(-1)?.kind === 'partOfSpeech' &&
      node.type === 'text' &&
      /^\s*of\s+\p{Lu}[\p{L}′ˊ-]*\.\s*$/u.test(node.data)
    ) {
      header.push({ kind: 'inline', html: getOuterHtml($, node).trim() });
    } else if (inHeader && header.at(-1)?.kind === 'partOfSpeech' && hasClass(node, 'mord')) {
      const following = nodes[index + 1];
      const period = following?.type === 'text' && following.data.startsWith('.');
      header.push({ kind: 'inline', html: getHtml($, node).trim() + (period ? '.' : '') });
      if (period) following.data = following.data.slice(1);
    } else if (inHeader && node.type === 'text' && /^[\s.,;:{}‖]*$/.test(node.data)) {
      if (
        /[,;]/.test(node.data) &&
        (header.at(-1)?.kind === 'partOfSpeech' || header.at(-1)?.kind === 'inline') &&
        next &&
        hasClass(next, 'pos')
      ) {
        header.push({ kind: 'text', text: node.data.replace(/[^,;]/g, '') });
      } else if (
        /[,;]/.test(node.data) &&
        nodes.slice(index + 1).some((later) => hasClass(later, 'hw'))
      ) {
        const punctuation = node.data.replace(/[^,;]/g, '');
        const previous = header.at(-1);
        if (previous?.kind === 'forms')
          header[header.length - 1] = { ...previous, html: previous.html.trimEnd() + punctuation };
        else header.push({ kind: 'text', text: punctuation });
      }
      continue;
    } else if (
      /^[\s,;]*(or|also)[\s,;]*$/i.test(getText($, node)) &&
      (inHeader || hasClass(nodes[index + 1] ?? node, 'hw'))
    ) {
      header.push(
        isElement(node)
          ? { kind: 'inline', html: getOuterHtml($, node) }
          : { kind: 'text', text: getText($, node) }
      );
    } else if (
      isElement(node) &&
      ['vmorph', 'amorph', 'nmorph', 'plu', 'sing'].some((cls) => hasClass(node, cls)) &&
      nodes.slice(index + 1).some((later) => hasClass(later, 'hw'))
    ) {
      header.push({ kind: 'forms', html: inlineHtml($, node) });
    } else if (
      !isBr(node) &&
      (grouped.has(node) || nodes.slice(index + 1).some((later) => hasClass(later, 'hw')))
    ) {
      const html = getOuterHtml($, node).replace(/[{}]/g, '');
      if (html.trim()) header.push({ kind: 'inline', html });
    } else if (!isBr(node)) {
      inHeader = false;
      body.push(node);
    }
  }
  const headwords = header
    .filter((part) => part.kind === 'headword')
    .map((part) => part.text.replace(/^‖\s*/, ''));
  if (headwords.length === 0) header.unshift({ kind: 'headword', text: key });
  const pronunciation = header
    .flatMap((part) => {
      if (part.kind !== 'pronunciation') return [];
      const $part = cheerio.load(part.html);
      $part('.pr-full').remove();
      return [$part.text()];
    })
    .find((text) => !/^\([\d,\s]+\)$/.test(text));
  /** The definition of a word form opens with its label, as in "imperfect of Wake". */
  const formLabel = $(body).find('.pos').addBack('.pos').first().text();
  return {
    headword: headwords[0] ?? key,
    alternateHeadwords: headwords.slice(1),
    pronunciation: pronunciation ? unwrapParenthesized(pronunciation) : null,
    partOfSpeech:
      header.find((part) => part.kind === 'partOfSpeech')?.text ?? (formLabel.trim() || null),
    header,
    content: parseContent($, body),
  };
}

function identify(
  content: ReadonlyArray<LexicalBlock>,
  prefix: string,
  claim: (id: string) => string | undefined
): LexicalBlock[] {
  return content.map((block) => {
    if (block.kind === 'section')
      return { ...block, content: identify(block.content, prefix, claim) };
    if (block.kind !== 'sense' && block.kind !== 'compound') return block;
    const path =
      block.kind === 'sense'
        ? [prefix, block.number.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')]
            .filter(Boolean)
            .join('-')
        : slugify(phraseName(block.headwords[0] ?? ''));
    return { ...block, id: claim(path), content: identify(block.content, path || prefix, claim) };
  });
}

export function parseEntry(key: string, rawHtml: string, resolve?: EntryResolver): DictionaryEntry {
  const decodedKey = decodeEntryKey(key);
  const slug = slugify(decodedKey);
  const $ = loadPreprocessedDocument(rawHtml, resolve);
  const row = SYNOPSIS_ROWS.get(slug);
  if (row) $('a[href="/pronunciation#277"]').attr('href', `/pronunciation#${row}`);
  const sections: AnyNode[][] = [[]];
  let current = sections[0];
  let hasHeadword = false;
  let hasBody = false;
  const grouped = new Set<AnyNode>();
  function collect(node: AnyNode, inGroup: boolean): void {
    if (isElement(node) && hasClass(node, 'mhw')) {
      for (const child of $(node).contents().toArray()) collect(child, true);
      return;
    }
    if (inGroup) grouped.add(node);
    if (isElement(node) && isTag(node, 'h2') && hasClass(node, 'hw')) {
      if (hasHeadword && hasBody) {
        current = [];
        sections.push(current);
        hasBody = false;
      }
      hasHeadword = true;
    } else if (
      isElement(node) &&
      ['def', 'def2', 'sn', 'sd', 'q', 'cs', 'col', 'cd', 'note', 'syn', 'usage', 'wordforms'].some(
        (cls) => hasClass(node, cls)
      )
    ) {
      hasBody = true;
    } else if (
      !inGroup &&
      node.type === 'text' &&
      /[\p{L}\p{N}]/u.test(node.data) &&
      !/^[\s,;]*(also|or)[\s,;]*$/i.test(node.data)
    ) {
      hasBody = true;
    }
    current.push(node);
  }
  for (const node of $.root().contents().toArray()) collect(node, false);
  const ids = new Set<string>();
  function claim(id: string): string | undefined {
    if (!id || ids.has(id)) return undefined;
    ids.add(id);
    return id;
  }
  return {
    key: decodedKey,
    slug,
    homographs: sections.map((nodes, index) => {
      const homograph = parseHomograph($, decodedKey, nodes, grouped);
      const prefix = sections.length > 1 ? String(index + 1) : '';
      return {
        ...homograph,
        id: claim(prefix),
        content: identify(homograph.content, prefix, claim),
      };
    }),
  };
}
