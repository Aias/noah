import * as cheerio from 'cheerio';
import type { LexicalBlock } from '../app/lib/types';

/** Words that say how a definition begins and not what it means. */
export const LEAD =
  /^(?:(?:to be|to|an?|the|hence|or|and|also|as|specifically|figuratively|fig|properly|in general|especially)\b[,:]? *)+/i;
/** Definitions that only name another headword. */
const POINTER =
  /^(?:See|Same as|An? (?:old|obsolete|variant|earlier|corrupt|contracted) (?:form|spelling) of|A contraction of|A corruption of) /;

interface Item {
  text: string;
  isLater: boolean;
}

interface Statement {
  items: Item[];
  source: 'list' | 'definition';
  sense?: string;
  label?: string;
  subject?: string;
}

/** The text of a block without its examples. Words added after 1913 stand between two marks. */
function plain(html: string): string {
  const $ = cheerio.load(html, null, false);
  $('.as, .ex, .fld, .mark, .spn').remove();
  $('.later').each((_, element) => void $(element).prepend('\uE0F1').append('\uE0F2'));
  return $.root().text().replace(/\s+/g, ' ').trim();
}

/** The text of a label that has a class, such as "[Obs.]" or "(Naut.)". */
function labelText(label: LexicalBlock | undefined, name: string): string | undefined {
  if (label?.kind !== 'label' || !label.html.includes(`class="${name}"`)) return undefined;
  return plain(label.html.replaceAll(`class="${name}"`, '')).replace(/[[\]\uE0F1\uE0F2]/g, '');
}

function split(text: string, separator: RegExp): Item[] {
  let isLater = false;
  return text.split(separator).map((part) => {
    const starts = part.includes('\uE0F1');
    const item = { text: part.replace(/[\uE0F1\uE0F2]/g, '').trim(), isLater: isLater || starts };
    isLater =
      part.lastIndexOf('\uE0F1') > part.lastIndexOf('\uE0F2') ||
      (isLater && !part.includes('\uE0F2'));
    return item;
  });
}

/**
 * The words that a definition gives as its meaning, such as "bold; courageous; daring". Those of
 * "the common, or harbor, porpoise" describe its last word.
 */
function* definitionItems(html: string, isWord: (text: string) => boolean): Generator<Item> {
  const text = plain(html)
    .replace(/\bCf\. [^.]+\.?/g, '')
    .replace(/\bpert\./g, 'pertaining');
  const pointed = text.replace(POINTER, '');
  if (pointed !== text) {
    const items = split(pointed, /,? and |,? or |[,;.]/).filter(({ text }) => text);
    if (items.every(({ text }) => isWord(text))) yield* items;
    return;
  }
  for (const clause of split(text, /[;.:]|—/)) {
    if (/, or [^,]+, [^,]+$/.test(clause.text)) continue;
    const words = split(clause.text, /, (?:or |and )?| or /).map(({ text }) => ({
      text: text.replace(LEAD, ''),
      isLater: clause.isLater,
    }));
    if (words.every(({ text }) => isWord(text))) yield* words;
  }
  for (const [, name] of html.matchAll(/<span class="altname">([^<]+)<\/span>/g))
    yield { text: name, isLater: false };
}

export function wordsOf(blocks: ReadonlyArray<LexicalBlock>): string[] {
  return blocks.flatMap((block) => {
    if (block.kind === 'sense' || block.kind === 'section') return wordsOf(block.content);
    if (block.kind !== 'definition' && block.kind !== 'synonyms') return [];
    return (
      block.html
        .replace(/<[^>]+>/g, '')
        .toLowerCase()
        .match(/[\p{L}-]{3,}/gu) ?? []
    );
  });
}

function listItems(html: string): Item[] {
  return split(
    plain(html).replace(/^[\s\uE0F1]*Syn\.?[\s\uE0F2]*(?:—|-)*/, ''),
    /[;,.]|\bSee(?: also)?\b/
  )
    .map((item) => ({ ...item, text: item.text.replace(LEAD, '') }))
    .filter(({ text }) => /^\p{L}/u.test(text) && text.split(' ').length <= 5 && text !== 'etc');
}

/** The words that a comparison of synonyms is about, which it names first. */
function comparedItems(html: string): Item[] {
  const [heading] = html.split(/\.(?:\s|<\/)/);
  return Array.from(heading.matchAll(/<a class="er"[^>]*>([^<]+)<\/a>/g), ([, text]) => ({
    text,
    isLater: false,
  }));
}

export function* statements(
  blocks: ReadonlyArray<LexicalBlock>,
  isWord: (text: string) => boolean,
  sense?: string,
  outerSubject?: string
): Generator<Statement> {
  let subject = outerSubject;
  for (const [index, block] of blocks.entries()) {
    subject = labelText(block, 'fld')?.replace(/[()]/g, '') ?? subject;
    if (block.kind === 'sense')
      yield* statements(block.content, isWord, sense ?? block.number.replace(/\.$/, ''), subject);
    else if (block.kind === 'section') yield* statements(block.content, isWord, sense, subject);
    else if (block.kind === 'synonyms')
      yield {
        items: listItems(block.html),
        source: 'list',
        sense: block.ownerSense?.replace(/\.$/, '') ?? sense,
        subject,
      };
    else if (block.kind === 'usage')
      yield { items: comparedItems(block.html), source: 'list', subject };
    else if (block.kind === 'definition') {
      const label = blocks
        .slice(index + 1)
        .find((next) => next.kind !== 'text' && next.kind !== 'figure');
      yield {
        items: Array.from(definitionItems(block.html, isWord)),
        source: 'definition',
        sense,
        label: labelText(label, 'mark')?.split(/[,;(]/)[0].trim(),
        subject,
      };
    }
  }
}

export function* opposites(blocks: ReadonlyArray<LexicalBlock>): Generator<string> {
  for (const block of blocks)
    if (block.kind === 'sense' || block.kind === 'section') yield* opposites(block.content);
    else if (block.kind === 'definition')
      for (const [, word] of block.html.matchAll(/<span class="ant">([^<]+)<\/span>/g)) yield word;
}
