import * as cheerio from 'cheerio';
import type { AnyNode, Text } from 'domhandler';
import {
  LONGEST_AUTHOR,
  tieDots,
  tieSuffixes,
  TOUCHES_PUNCTUATION,
} from '../app/(dictionary)/format';
import { escapeHtml } from '../app/(dictionary)/text';
import {
  type CompoundForm,
  type DictionaryEntry,
  type HeaderPart,
  LATER_TITLE,
  type LexicalBlock,
} from '../app/lib/types';
import { italicizeLetters, markLanguages } from './notation';
import { textNodes } from './source-dom';

/** What stands before a name that belongs to a sentence, as in "mentioned in Rev. xiii. 18". */
export const INSIDE_SENTENCE = /[a-z0-9,;([—][\s\uE000-\uF00F]*$/;
/** The elements that start on a new line, as entry.css shows them. */
const PARAGRAPH = 'div:not(.compound > .etymology, .compound > .forms), blockquote, figure, table';

export function printedText(nodes: ReadonlyArray<AnyNode>): Text[] {
  return textNodes(nodes).filter(({ data }) => data.trim());
}

/** Marks the writers' names, and the paragraphs that end in one. */
function markAuthors($: cheerio.CheerioAPI, texts: ReadonlyArray<Text>): void {
  $('.rj, .au, .qau').each((_, element) => {
    const name = $(element);
    const [first] = printedText([element]);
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
    const next = texts[start + printedText([element]).length];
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
export function markAdditions($: cheerio.CheerioAPI, texts: ReadonlyArray<Text>): void {
  const later = texts.map((node) => $(node).closest('.later').length > 0);
  for (const [index, node] of texts.entries()) {
    const starts = later[index] && !later[index - 1];
    const ends = later[index] && !later[index + 1];
    if (!starts && !ends) continue;
    const words = node.data.split(/(\s+)/);
    const first = words[0] ? 0 : 2;
    const last = words.length - (words.at(-1) ? 1 : 3);
    const rest = words.slice(last + 1).join('') + (texts[index + 1]?.data ?? '');
    $(node).replaceWith(
      words
        .map((word, at) => {
          const corners = [
            starts && at === first && (TOUCHES_PUNCTUATION.test(word) ? 'added over' : 'added'),
            ends &&
              at === last &&
              (TOUCHES_PUNCTUATION.test(rest) ? 'added-end under' : 'added-end'),
          ];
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

/** An entry as HTML for `app/entry/entry.css`. A link without an address becomes plain text. */
export function renderEntry(
  { homographs, later }: DictionaryEntry,
  addressOf: (slug: string) => string | null,
  writeSpeech = (partOfSpeech: string) => partOfSpeech
): cheerio.CheerioAPI {
  const html = homographs
    .map(
      ({ id, header, content }) =>
        `<div class="homograph"${id ? ` id="${escapeHtml(id)}"` : ''}><div class="header">${renderHeader(header)}</div> ${renderContent(content)}</div>`
    )
    .join('');
  const $ = cheerio.load(tieSuffixes(italicizeLetters(tieDots(html))), {}, false);
  if (later) $('.homograph').addClass('later').attr('title', LATER_TITLE);
  $('.pr-full').each((_, element) => {
    $(element).parent().attr('title', $(element).text());
    $(element).remove();
  });
  $('a[href^="/entry/"]').attr('href', (_, href) => {
    const [slug] = href.slice('/entry/'.length).split('#');
    return addressOf(decodeURIComponent(slug));
  });
  $(':is(div, em, span, strong):empty').remove();
  for (const node of printedText($('.pos, .partOfSpeech').toArray()))
    node.data = writeSpeech(node.data);
  $('span:has(div, table, pre, blockquote)').each((_, element) => {
    element.tagName = 'div';
  });
  $('.homograph').each((_, homograph) => {
    const texts = printedText([homograph]);
    markAuthors($, texts);
    markAdditions($, texts);
  });
  return $;
}
