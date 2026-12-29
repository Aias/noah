import { isHeading, isInset, type Before, type Chunk, type Kind, type Word } from './chunk';
import {
  ADDED,
  ADDED_END,
  AUTHOR,
  CELL,
  COMPOUND,
  END,
  ENTRY,
  FOREIGN,
  HEADING,
  ITALIC,
  LEGEND,
  LINK,
  LONGEST_AUTHOR,
  NOTE,
  PICTURE,
  QUOTATION,
  SENSE,
  SIGN,
  SMALL,
  STYLE_BASE,
  SYNONYMS,
  TIE,
  TOUCHES_PUNCTUATION,
  VERSE,
} from './format';
import type { Typesetter } from './typesetter';

/** Where a line may break inside a word: after a hyphen or dash, but not between two years. */
const AFTER_HYPHEN = /(?<=[\p{L}\p{M}\p{N}′][-–—/])(?<!\d–(?=\d))(?=[^-–—/])/u;
const ENDS_IN_HYPHEN = /[\p{L}\p{M}\p{N}′][-–—/]$/u;
const CLOSES = /^[,.;:!?)\]”’]/;
/** Rems between linked pictures that stand in a line, beside the space. */
const LINKED_PICTURE_GAP = 0.125;

/** The paragraphs that marks in the text start. */
const STARTED_BY: Readonly<Record<string, Kind>> = {
  [SENSE]: 'text',
  [SYNONYMS]: 'text',
  [NOTE]: 'note',
  [LEGEND]: 'legend',
  [QUOTATION]: 'quotation',
  [END]: 'rest',
  [HEADING]: 'heading',
};

/** Reads the text of a chunk, as the files in `/text` contain it, into words and paragraphs. */
export function readChunk(text: string, typesetter: Typesetter): Chunk {
  const chunk: Chunk = {
    text,
    words: [],
    before: [],
    slugs: [],
    entries: [],
    headwords: [],
    paragraphs: new Map(),
    links: new Map(),
    pictures: new Map(),
    tables: [],
    lines: new Map(),
    width: 0,
  };
  const { words, before: befores, headwords, paragraphs, links, pictures, tables } = chunk;
  let isTable = false;
  let style = 0;
  let slug = '';
  let before: Before = 'paragraph';
  let paragraph: { kind: Kind } = { kind: 'entry' };
  let paragraphStart = 0;
  /** First word of the author being read, or of the last one that ended the text. */
  let author = -1;
  let inAuthor = false;
  let inCompounds = false;
  /** Whether the name being read is foreign. A change of style or another mark ends it. */
  let isForeign = false;
  const start = (next: Kind) => {
    closeAuthor();
    before = 'paragraph';
    paragraph = { kind: next };
  };
  const put = (word: Word) => {
    if (before === 'paragraph') {
      paragraphStart = words.length;
      paragraphs.set(paragraphStart, paragraph.kind);
    }
    words.push(word);
    befores.push(before);
  };
  /** Leaves the author at the edge only if nothing follows, and keeps the name on one line. */
  const closeAuthor = () => {
    const name = words.slice(author);
    const length = name.reduce((sum, word) => sum + word.text.length + 1, 0);
    if (
      author > 0 &&
      author < words.length &&
      !inAuthor &&
      length <= LONGEST_AUTHOR &&
      befores[author] !== 'paragraph'
    ) {
      befores[author] = 'author';
      for (let index = author + 1; index < words.length; index++)
        if (befores[index] === 'space') befores[index] = 'tie';
    }
    author = -1;
  };
  for (const { 0: part, index } of text.matchAll(
    /\n| +|\u00A0|\uF002[^\uF002]*\uF002[^\uF002]*\uF002|[\uE000-\uE3FF]|\uF000[^\uF000]*\uF000|\uF001[^\uF001]*\uF001|[\uF003-\uF00C]|\uF00D[^\uF00D]*\uF00D|[\uF00E-\uF010]|‖(?=\p{L})|[^ \n\u00A0\uE000-\uF010]+/gu
  )) {
    const first = part[0];
    if (isForeign && /[\n\uE000-\uF010]/.test(first)) {
      before = 'nothing';
      put(typesetter.foreignMark(words[words.length - 1]));
      isForeign = false;
    }
    if (first === TIE) before = 'tie';
    else if (first === ' ') before = before === 'tie' || before === 'paragraph' ? before : 'space';
    else if (first === '\n') {
      style = 0;
      inCompounds = false;
      headwords[headwords.length - 1]?.push(words.length);
      start('entry');
    } else if (first === AUTHOR) {
      inAuthor = !inAuthor;
      if (inAuthor) {
        if (author < 0) author = words.length;
        if (before !== 'paragraph') before = 'space';
      }
    } else if (first === VERSE) {
      if (before !== 'paragraph') paragraphs.set(paragraphStart, 'verse');
      start('verse');
    } else if (first === COMPOUND) {
      if (!inCompounds) start('text');
      else if (before !== 'paragraph') {
        befores.push('space');
        words.push(typesetter.word('—', 0));
        before = 'space';
        author = -1;
      }
      inCompounds = true;
    } else if (first === CELL) {
      if (!isTable) tables.push([]);
      isTable = true;
      tables[tables.length - 1].push(words.length);
      put({ ...typesetter.word('', SMALL) });
      before = 'nothing';
    } else if (first in STARTED_BY) {
      isTable = false;
      start(first === HEADING && !words.length ? 'title' : STARTED_BY[first]);
      if (first !== QUOTATION && first !== END) inCompounds = false;
    } else if (first === LINK) slug = part.slice(1, -1);
    else if (first === ENTRY) {
      chunk.slugs.push(part.slice(1, -1));
      chunk.entries.push(words.length);
      headwords.push([words.length]);
    } else if (first === PICTURE) {
      const [, image, caption] = part.split(PICTURE);
      const [file, width, height, description, scale, address, appendix] = image.split('|');
      if (!typesetter.captions) continue;
      const after = Math.max(0, words.length - 1);
      pictures.set(after, [
        ...(pictures.get(after) ?? []),
        {
          file,
          width: Number(width),
          height: Number(height),
          description,
          scale,
          address,
          isInAppendix: Boolean(appendix),
          caption: typesetter.captions.read(caption),
        },
      ]);
    } else if (first >= '\uE000' && first <= '\uE3FF') style = first.charCodeAt(0) - STYLE_BASE;
    else {
      if (!inAuthor && before !== 'paragraph') author = -1;
      const small = isInset(paragraph.kind) ? SMALL : 0;
      if (first === ADDED || first === ADDED_END) {
        if (first === ADDED_END) before = 'nothing';
        const touches = TOUCHES_PUNCTUATION.test(text.slice(index + 1));
        put(typesetter.corner(first, small, touches, words[words.length - 1]));
        before = 'nothing';
        continue;
      }
      if (part === FOREIGN && text[index + 1] !== ' ') {
        isForeign = true;
        continue;
      }
      if (first === SIGN) {
        const sign = part.slice(1, -1);
        if (slug) links.set(words.length, slug);
        const gap = slug ? LINKED_PICTURE_GAP : 0;
        put(sign.startsWith('<') ? typesetter.sample(sign) : typesetter.sign(sign, gap));
        before = 'nothing';
        continue;
      }
      if (before === 'break' && CLOSES.test(part)) before = 'nothing';
      const { kind } = paragraph;
      const set = style | (inAuthor ? SMALL | ITALIC : small);
      for (const segment of part.split(AFTER_HYPHEN)) {
        if (slug) links.set(words.length, slug);
        put(
          isHeading(kind) ? typesetter.headingWord(segment, kind) : typesetter.word(segment, set)
        );
        before = 'break';
      }
      if (!ENDS_IN_HYPHEN.test(part)) before = 'nothing';
    }
  }
  closeAuthor();
  return chunk;
}
