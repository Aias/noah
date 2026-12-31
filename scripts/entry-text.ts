import {
  ACCENT,
  ADDED,
  ADDED_END,
  AUTHOR,
  AUTHORS,
  BOLD,
  CELL,
  COMPOUND,
  END,
  ENTRY,
  HEADING,
  ITALIC,
  LANGUAGE,
  LEGEND,
  LINK,
  MUTED,
  NOTE,
  OVERLINE,
  PICTURE,
  QUOTATION,
  SENSE,
  SIGN,
  SMALL,
  SMALL_CAPS,
  SMALLER,
  STYLE_BASE,
  STYLE_COUNT,
  SUBSCRIPT,
  SUPERSCRIPT,
  SYNONYMS,
  TIE,
  VERSE,
  escapeHtml,
  tieDots,
} from '../app/(dictionary)/format';
import { abbreviateSpeech } from '../app/lib/part-of-speech';
import type { DictionaryEntry, HeaderPart, LexicalBlock } from '../app/lib/types';
import { INSIDE_SENTENCE } from './entry-html';
import { placeInGallery } from './gallery';
import { italicizeLetters, markLanguages } from './notation';
import { scaleNotes } from './scale-notes';

/** Marks text added after 1913, beside the bits of its style. */
export const LATER = STYLE_COUNT;

/** The grid of a picture made of letters, in the pixels of the other pictures. */
const GRID_COLUMN = 10.5;
const GRID_ROW = 12;

const ITALIC_CLASSES = new Set(
  'altname altnpluf ant asp au class contr cref ets etsep ex examp fam fld gen isa mark member ord part parts phylum pluf pos prod ptcl qau sig spn stype subfam subord suborder uex var varn'.split(
    ' '
  )
);
const BOLD_CLASSES = new Set(['bold', 'col', 'colf', 'universbold', 'wf']);
const SMALL_CAPS_CLASSES = new Set(['adjf', 'conjf', 'decf', 'er', 'plw', 'sc', 'singw']);
const MUTED_CLASSES = new Set(['au', 'dates', 'ety', 'fld', 'mark', 'pos', 'pr', 'rj']);
const SMALL_CLASSES = new Set(['fld', 'mark']);
const DERIVED_WORD = /^\s*<span class="wf"/;
/** The plural after a noun, which "n. pl." without a semicolon would call a plural noun. */
const PLURAL = /^(?:<[^>]*>)*pl\./;
const PART_OF_SPEECH = /class="pos"[^>]*>[^<]*<\/\w+>\s*$/;
const ENTITIES = new Map([
  ['&amp;', '&'],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&nbsp;', ' '],
]);

interface OpenTag {
  tag: string;
  style: number;
  hidden: boolean;
  isAuthor: boolean;
  isSpeech: boolean;
  /** Columns of a table that a cell takes after its own. */
  spanned: number;
}

/** The text of an entry with style switches, one line for each homograph. */
export class EntryText {
  text = '';
  private style = 0;
  private inAuthor = false;
  private inNote = false;
  private inAddition = false;
  private inMarked = false;
  /** Where the last words added after 1913 end. */
  private additionEnd = 0;

  /** `base` is `LATER` for an entry that was added as a whole. */
  constructor(private base = 0) {}

  add(value: string, marked: number): void {
    const words = value.replace(/[^\S\u00A0]+/g, ' ');
    if (!words) return;
    const plain = marked & ~LATER;
    const style = this.inMarked && !this.inAuthor ? (plain & ~MUTED) | ACCENT : plain;
    const isAdded = ((marked | this.base) & LATER) > 0;
    const text = words.trimStart();
    if (text && !isAdded) this.endAddition();
    if (this.style !== style) {
      this.text += String.fromCharCode(STYLE_BASE + style);
      this.style = style;
    }
    this.text += words.slice(0, words.length - text.length);
    if (text && isAdded && !this.inAddition) {
      this.text += ADDED;
      this.inAddition = true;
    }
    this.text += text;
    if (text && isAdded) this.additionEnd = this.text.trimEnd().length;
  }

  endAddition(): void {
    if (!this.inAddition) return;
    this.text =
      this.text.slice(0, this.additionEnd) + ADDED_END + this.text.slice(this.additionEnd);
    this.inAddition = false;
  }

  mark(mark: string): void {
    if (mark === AUTHOR) this.inAuthor = !this.inAuthor;
    if (mark === NOTE || mark === END) this.inNote = mark === NOTE;
    this.text += mark;
  }

  addHtml(html: string, base: number, lineEnd = ' '): void {
    const open: OpenTag[] = [
      { tag: '', style: base, hidden: false, isAuthor: false, isSpeech: false, spanned: 0 },
    ];
    for (const match of italicizeLetters(html).matchAll(
      /<figure>.*?<\/figure>|<span class="type-[^>]*>(?:<span[^>]*>[^<]*<\/span>|<\/?(?:em|strong)[^>]*>|[^<])*<\/span>|<(\/?)([a-z0-9]+)([^>]*)>|&[a-z]+;|[^<&]+/g
    )) {
      const [token, close, tag, attributes] = match;
      const { style, hidden, isSpeech } = open[open.length - 1];
      if (token.startsWith('<figure>')) {
        this.addPicture(token);
        continue;
      }
      // The tags in a quotation may start or end outside it.
      if (tag === 'mark') {
        this.inMarked = !close;
        continue;
      }
      if (token.startsWith('<span class="type-')) this.text += SIGN + token + SIGN;
      else if (!tag) {
        const text = ENTITIES.get(token) ?? token;
        if (hidden) continue;
        const inRows = open.some(({ tag }) => tag === 'pre');
        for (const [row, line] of (inRows ? text.split('\n') : [text]).entries()) {
          if (row) this.mark(VERSE);
          this.add(isSpeech ? abbreviateSpeech(line) : line, style);
        }
      } else if (tag === 'br') {
        if (open.some(({ tag }) => /^t[dh]$/.test(tag))) this.add(' ', style);
        else this.mark(open.some(({ tag }) => /^(?:pre|caption)$/.test(tag)) ? VERSE : lineEnd);
      } else if (tag === 'img') {
        if (attributes.includes('class="inline"'))
          this.text += SIGN + pictureOf(token).join('|') + SIGN;
        else this.addPicture(token);
      } else if (close) {
        for (let { spanned } = open[open.length - 1]; spanned > 0; spanned--) this.mark(CELL);
        if (tag === 'a' || tag === 'tr') this.text += LINK + LINK;
        if (/^(?:t[dh]|div|blockquote)$/.test(tag)) this.add(' ', style);
        if (/^(?:tr|caption|pre)$/.test(tag)) this.mark(VERSE);
        if (tag === 'pre' || tag === 'table') this.mark(this.inNote ? NOTE : END);
        if (open.pop()?.isAuthor) this.mark(AUTHOR);
      } else {
        if (/^h[1-3]$/.test(tag) || attributes.includes('class="byline"')) this.mark(HEADING);
        else if (/^(?:pre|table)$/.test(tag) || attributes.includes('class="verse"'))
          this.mark(QUOTATION);
        else if (tag === 'p' && !this.text.endsWith(ENTRY)) this.mark(SENSE);
        if (/^t[dh]$/.test(tag)) this.mark(CELL);
        const classes = attributes.match(/class="([^"]*)"/)?.[1].split(' ') ?? [];
        const isAuthor =
          !this.inAuthor &&
          (classes.includes('rj') ||
            (classes.includes('au') &&
              (!INSIDE_SENTENCE.test(this.text) ||
                PART_OF_SPEECH.test(html.slice(0, match.index)))));
        if (isAuthor) this.mark(AUTHOR);
        open.push({
          tag,
          style: tagStyle(tag, classes, style),
          hidden: hidden || classes.includes('pr-full'),
          isAuthor,
          isSpeech: isSpeech || classes.includes('pos'),
          spanned: Number(attributes.match(/colspan="(\d+)"/)?.[1] ?? 1) - 1,
        });
        const id = attributes.match(/ id="([^"]*)"/)?.[1];
        if (id) this.text += `${ENTRY}/${id}${ENTRY}`;
        const href = attributes.match(/href="(?:(?:\/entry\/|#)([^"#]*)|(\/pronunciation[^"]*))/);
        if (href) this.text += LINK + decodeURIComponent(href[1] ?? href[2]) + LINK;
        const author = attributes.match(/data-author="([^"]*)"/)?.[1];
        if (author) this.text += LINK + AUTHORS + author + LINK;
      }
    }
  }

  addPicture(html: string): void {
    const caption = new EntryText();
    caption.addHtml(html.match(/<figcaption>(.*)<\/figcaption>/s)?.[1] ?? '', 0);
    caption.endAddition();
    this.text += ['', pictureOf(html).join('|'), caption.text.trim(), ''].join(PICTURE);
  }

  endParagraph(): void {
    this.endAddition();
    this.text = `${this.text.trimEnd()}\n`;
    this.style = 0;
  }
}

/**
 * The file, width, height, description and scale notes of a picture, then its address in the gallery
 * and the abbreviation for the Appendix if it is only there. For a picture made of letters, its lines
 * are the description.
 */
function pictureOf(html: string): string[] {
  const lines = html
    .match(/<pre>(.*)<\/pre>/s)?.[1]
    .replace(/ /g, TIE)
    .split('\n');
  if (lines)
    return [
      '',
      `${Math.max(...lines.map(({ length }) => length)) * GRID_COLUMN}`,
      `${lines.length * GRID_ROW}`,
      lines.join(' '),
    ];
  const image = html.match(/src="([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]*)"/);
  if (!image) throw new Error(`A picture without a size or description: ${html}`);
  const description = new EntryText();
  description.addHtml(image[4], 0);
  const [, file, width, height] = image;
  const { address, isInAppendix } = placeInGallery(file);
  const appendix = isInAppendix ? 'App.' : '';
  return [file, width, height, description.text, scaleNotes(file), address, appendix];
}

function tagStyle(tag: string, classes: string[], outer: number): number {
  let style = outer;
  if (classes.includes('plain')) style &= ~(ITALIC | BOLD | SMALL_CAPS);
  if (classes.includes('pr')) style &= ~(BOLD | SMALL_CAPS);
  if (classes.includes('qex')) style &= ~MUTED;
  if (classes.some((name) => MUTED_CLASSES.has(name))) style |= MUTED;
  if (classes.includes('later')) style |= LATER;
  if (classes.some((name) => SMALL_CLASSES.has(name))) style |= SMALL;
  if (classes.some((name) => SMALL_CAPS_CLASSES.has(name))) style |= SMALL_CAPS;
  if (classes.includes('language')) style |= LANGUAGE;
  if (/^(?:em|i)$/.test(tag) || classes.some((name) => ITALIC_CLASSES.has(name))) style |= ITALIC;
  if (/^(?:strong|b)$/.test(tag) || classes.some((name) => BOLD_CLASSES.has(name))) style |= BOLD;
  if (tag === 'small') style |= SMALLER | MUTED;
  if (tag === 'sup') style |= SUPERSCRIPT;
  if (tag === 'sub') style |= SUBSCRIPT;
  if (classes.includes('vinc')) style |= OVERLINE;
  return style;
}

export function addHeader(text: EntryText, parts: ReadonlyArray<HeaderPart>): void {
  for (const [i, part] of parts.entries()) {
    const content = 'text' in part ? part.text : part.html;
    if (i > 0 && !/^[,.;:!?)]/.test(content)) text.add(' ', 0);
    const html = part.html ?? escapeHtml(content);
    if (part.kind === 'headword') text.addHtml(html, BOLD);
    else if (part.kind === 'partOfSpeech') text.addHtml(`<span class="pos">${html}</span>`, 0);
    else text.addHtml(html, part.kind === 'inline' ? 0 : MUTED);
  }
  text.add(' ', 0);
}

export function addContent(
  text: EntryText,
  blocks: ReadonlyArray<LexicalBlock>,
  inCompound = false
): void {
  for (const [index, block] of blocks.entries()) {
    switch (block.kind) {
      case 'sense':
        text.add(' ', 0);
        if (!inCompound && blocks.slice(0, index).some(({ kind }) => kind === 'sense'))
          text.mark(SENSE);
        text.addHtml(
          block.number.replace(/[a-z]/, '<em>$&</em>'),
          (/[a-z]/.test(block.number) ? 0 : BOLD | SMALL) | (block.numberLater ? LATER : 0)
        );
        text.add(TIE, 0);
        addContent(text, block.content, inCompound);
        break;
      case 'compound': {
        text.add(' ', 0);
        text.mark(COMPOUND);
        text.addHtml(block.headwordHtml, 0);
        const next = block.content.find((child) => child.kind !== 'figure');
        if (next && (!('html' in next) || !/^[\s,.;:!?)]/.test(next.html))) text.add(' ', 0);
        addContent(text, block.content, true);
        break;
      }
      case 'section':
        text.add(block.content[0]?.kind === 'label' ? ' — ' : ' ', 0);
        addContent(text, block.content, inCompound);
        break;
      case 'quotation':
        text.add(' ', 0);
        text.mark(QUOTATION);
        text.addHtml(block.html, MUTED | ITALIC, VERSE);
        for (const [i, author] of block.authors.entries()) {
          text.mark(AUTHOR);
          text.addHtml(block.authorsHtml?.[i] ?? author, MUTED);
          text.mark(AUTHOR);
        }
        text.mark(END);
        break;
      case 'forms':
        if (DERIVED_WORD.test(block.html)) {
          text.add(/—\s*$/.test(text.text) ? ' ' : ' — ', 0);
          text.addHtml(block.html, 0);
          break;
        }
        text.add(' ', 0);
        text.addHtml(block.html, MUTED);
        break;
      case 'note':
        text.add(' ', 0);
        text.mark(NOTE);
        text.addHtml(block.html, MUTED, NOTE);
        text.mark(END);
        break;
      case 'legend':
        text.add(' ', 0);
        text.mark(LEGEND);
        text.addHtml(block.html, MUTED);
        text.mark(END);
        break;
      case 'synonyms':
      case 'usage':
        text.add(' ', 0);
        text.mark(SYNONYMS);
        text.addHtml(block.html, MUTED);
        break;
      case 'figure':
        text.addPicture(block.html);
        break;
      case 'definition':
      case 'text':
        text.addHtml(block.html, 0);
        break;
      case 'label':
        if (!text.text.endsWith('(')) text.add(' ', 0);
        text.addHtml(block.html, MUTED | ITALIC | SMALL);
        break;
      case 'etymology':
        text.add(' ', 0);
        text.addHtml(markLanguages(block.html), MUTED);
    }
  }
}

export function tidy(text: string): string {
  return tieDots(text)
    .replace(/☞ /g, `☞${TIE}`)
    .replace(/ (?=[\uE000-\uF000]* )/g, '')
    .replace(/ (?=[\uE000-\uE7FF\uF00B\uF00C]*[,;][\uE000-\uE7FF]* )/g, '');
}

export function entryText(entry: DictionaryEntry): string {
  const text = new EntryText(entry.later ? LATER : 0);
  for (const homograph of entry.homographs) {
    addHeader(text, homograph.header);
    const next = homograph.content.find(({ kind }) => kind !== 'figure');
    if (
      homograph.header.at(-1)?.kind === 'partOfSpeech' &&
      next?.kind === 'forms' &&
      PLURAL.test(next.html)
    )
      text.add('; ', MUTED);
    addContent(text, homograph.content);
    text.endParagraph();
  }
  return ENTRY + entry.slug + ENTRY + tidy(text.text);
}
