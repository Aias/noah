import { LATER_TITLE } from '~/lib/types';
import {
  ADDED,
  ADDED_END,
  AUTHOR,
  BOLD,
  CELL,
  COMPOUND,
  END,
  ITALIC,
  LEGEND,
  LINK,
  MUTED,
  NOTE,
  PICTURE,
  QUOTATION,
  SENSE,
  SIGN,
  SMALL,
  STYLE_BASE,
  SYLLABLE,
  SYNONYMS,
  TIE,
  VERSE,
} from './format';

const between = (mark: string, end = mark) => `${mark}([^${end}]*)${end}`;
export const PICTURES = new RegExp(between(PICTURE) + `([^${PICTURE}]*)${PICTURE}`, 'g');
export const SIGNS = new RegExp(between(SIGN), 'g');
const LINKS = new RegExp(between(LINK), 'g');
const AUTHORS = new RegExp(` ?${between(AUTHOR)}`, 'g');
const BREAKS = SENSE + COMPOUND + SYNONYMS + NOTE + QUOTATION + VERSE + END + LEGEND;

/** Writes the signs in the text as words, and leaves out the addresses of its links. */
export function withoutSigns(text: string): string {
  return text
    .replace(SIGNS, (_, sign: string) =>
      sign.startsWith('<') ? sign.replace(/<[^>]*>/g, '') : `[${sign.split('|')[3]}]`
    )
    .replace(LINKS, '');
}

/** The text of a headword as plain text, with a line for each sense, compound and quotation. */
export function plainText(text: string): string {
  return withoutSigns(text)
    .replace(/[\uE000-\uEFFF]/g, '')
    .replaceAll(SYLLABLE, '')
    .replaceAll(TIE, ' ')
    .replaceAll(ADDED, `[${LATER_TITLE}: `)
    .replaceAll(ADDED_END, ']')
    .replaceAll(CELL, '\t')
    .replace(AUTHORS, ' $1')
    .replace(new RegExp(`(?: *[${BREAKS}])+ *`, 'g'), '\n')
    .replace(/ {2,}/g, ' ')
    .trim();
}

const style = (bits: number) => String.fromCharCode(STYLE_BASE + bits);
/** The number of a meaning. */
const NUMBER = style(BOLD | SMALL);
/** The forms and the etymology of a word, in brackets after it. */
const BRACKETS = new RegExp(
  `^([^${BREAKS}${NUMBER}]*?) (${style(MUTED)}\\[.*?\\])${style(0)} (?!${style(MUTED)})`
);
/** The first number runs on after the headword. The thesaurus sets all of them so. */
const FIRST_NUMBER = new RegExp(`(?<=^[^${COMPOUND}]*)${NUMBER}(?=.*${SENSE}${NUMBER})`);
const LEGENDS = new RegExp(between(LEGEND, END), 'g');
const QUOTATIONS = new RegExp(between(QUOTATION, END), 'g');
const PARAGRAPHS = new RegExp(`([${BREAKS}]?)([^${BREAKS}]+)`, 'g');
const STYLED = /([\uE000-\uEFFF])([^\uE000-\uEFFF]*)/g;
/** The words between spaces and marks. */
const WORDS = /[^\s\uF000-\uF010](?:[^\uF000-\uF010]*[^\s\uF000-\uF010])?/g;

/** The asterisks around words in a style. */
function asterisks(mark: string): string {
  const bits = mark.charCodeAt(0) - STYLE_BASE;
  return ((bits & (BOLD | SMALL)) === BOLD ? '**' : '') + (bits & ITALIC ? '*' : '');
}

/** The text of a headword as Markdown without its pictures. The headword links to its address. */
export function markdown(text: string, address: string): string {
  const marked = withoutSigns(text.replace(PICTURES, '').replace(LEGENDS, ''))
    .replace(/[*`]/g, '\\$&')
    .replace(BRACKETS, `$1${SENSE}$2${SENSE}`)
    .replace(FIRST_NUMBER, `${SENSE}$&`)
    .replace(QUOTATIONS, (quotation) =>
      quotation.replace(STYLED, '$2').replace(AUTHORS, `${VERSE}— $1`)
    )
    .replace(STYLED, (_, mark: string, words: string) =>
      words.replace(WORDS, asterisks(mark) + '$&' + asterisks(mark))
    )
    .replace(/\*\*(.+?)\*\*/, `**[$1](${address})**`);
  let markdown = '';
  let indent = '';
  let quote = '';
  for (const [, mark, words] of marked.matchAll(PARAGRAPHS)) {
    const line = plainText(words);
    if (!line) continue;
    const [number = ''] = (mark === SENSE && /^\d+\. /.exec(line)) || [];
    if (number || mark === COMPOUND || mark === SYNONYMS) indent = '';
    if (mark !== VERSE) quote = mark === QUOTATION ? '> ' : '';
    markdown += (mark === VERSE ? '  \n' : '\n\n') + indent + quote + line;
    if (number) indent = ' '.repeat(number.length);
  }
  return markdown.trim();
}
