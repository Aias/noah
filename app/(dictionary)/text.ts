import {
  ACCENT,
  ADDED,
  ADDED_END,
  AUTHOR,
  BOLD,
  CELL,
  COMPOUND,
  END,
  ENTRY,
  HEADING,
  LEGEND,
  hrefOf,
  ITALIC,
  LANGUAGE,
  LINK,
  LONGEST_AUTHOR,
  NOTE,
  OVERLINE,
  PICTURE,
  pictureMasks,
  QUOTATION,
  SENSE,
  SIGN,
  SMALL,
  SMALL_CAPS,
  STYLE_BASE,
  SYLLABLE,
  SYNONYMS,
  TIE,
  TOUCHES_PUNCTUATION,
  VERSE,
} from './format';
import { attributes, scales, SMALL_SCALE } from './styles';
import { measureSample } from './type-sample';

/** Where a line may break inside a word: after a hyphen or dash, but not between two years. */
const AFTER_HYPHEN = /(?<=[\p{L}\p{M}\p{N}′][-–—/])(?<!\d–(?=\d))(?=[^-–—/])/u;
const ENDS_IN_HYPHEN = /[\p{L}\p{M}\p{N}′][-–—/]$/u;
const CLOSES = /^[,.;:!?)\]”’]/;

/** Rems for each pixel of a picture, in proportion to the smaller type. */
export const PICTURE_SCALE = 0.75 / 16;
/** Rems between linked pictures that stand in a line, beside the space. */
const LINKED_PICTURE_GAP = 0.125;
/**
 * Stands before a foreign word in the book and in the text, and is drawn small and raised after it.
 * The explanatory notes print the mark itself, with a space after it.
 */
const FOREIGN = '‖';
const FOREIGN_SCALE = 0.72;
/** Ems between the word and that mark. */
const FOREIGN_GAP = 0.09;
/** Ems between them where the word ends in a stress mark, which looks like the mark. */
const FOREIGN_GAP_AFTER_STRESS = 0.22;
const ENDS_IN_STRESS = /[′ˊ]$/;
/** The least ems between a text and its author. */
const AUTHOR_GAP = 0.75;
/** Rems of a column that a sample of type leaves empty. */
const BESIDE_SAMPLE = 2.25;
/** The most ems between two columns of a table. */
const CELL_GAP = 1;
/** The least part of the rows of a table that must fit in the column for its cells to line up. */
const SHORT_ROWS = 0.75;
/** The least text in the first of two columns, beside that in the second, for them to be halves. */
const PAIRED = 0.6;
const FIGURES = /^[−-]?[\d.,]*\d[\d.,]*$|^—$/;

/** The capitals and sizes of headings, beside those of the text, and the ems after each letter. */
const HEADINGS = {
  title: { style: SMALL_CAPS, scale: 1.25 / 0.8125, spacing: 0.12 },
  heading: { style: LANGUAGE, scale: 0.9375 / 0.8125, spacing: 0.08 },
};

/** What a space may give up, and what it may gain before the line looks loose, in ems. */
const SHRINK = 0.055;
const STRETCH = 0.155;
/** Lines whose spaces would gain more ems than this end where their text ends. */
const WIDEST_SPACING = 0.85;
/** The least part of its column that the last line of a paragraph should fill. */
const SHORTEST_LAST_LINE = 0.25;
/** What a line costs beside the cube of its looseness, on the scale of TeX's demerits. */
const LINE_COST = 10;
const HYPHEN_COST = 2500;
const SECOND_HYPHEN_COST = 200_000;
const UNEVEN_COST = 3000;
const SHORT_LAST_LINE_COST = 20_000_000;
const AUTHOR_ALONE_COST = 1_000_000;
const OVERFULL_COST = 1e12;

/** The part of a mark that stands outside the column when a line ends or starts with it. */
const HANGING_AT_END: Readonly<Record<string, number>> = {
  '-': 0.6,
  '.': 0.7,
  ',': 0.7,
  ';': 0.4,
  ':': 0.4,
  '’': 0.5,
  '”': 0.5,
  '—': 0.25,
  ')': 0.15,
  ']': 0.15,
};
const HANGING_AT_START: Readonly<Record<string, number>> = {
  '‘': 0.6,
  '“': 0.6,
  '—': 0.25,
  '(': 0.15,
  '[': 0.15,
};

export interface Picture {
  /** Empty for a picture made of letters, as beside Abracadabra, whose lines are the description. */
  file: string;
  width: number;
  height: number;
  description: string;
  /** The layers of the background that color the notes of its scale. */
  scale: string;
  /** Whether it is only in the Appendix. */
  isInAppendix: boolean;
  caption: Chunk;
}

/** What stands before a word. A line may break at a space or a break. */
type Before = 'space' | 'break' | 'tie' | 'nothing' | 'paragraph' | 'author';

/** The rest of a paragraph stands after a quotation, without an indent. */
type Kind =
  | 'entry'
  | 'text'
  | 'rest'
  | 'quotation'
  | 'verse'
  | 'note'
  | 'legend'
  | keyof typeof HEADINGS;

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

/** Whether a paragraph is set small, from the edge that quotations and notes share. */
function isInset(kind?: Kind): boolean {
  return kind === 'quotation' || kind === 'verse' || kind === 'note' || kind === 'legend';
}

/** A place where a word may be divided. */
interface Division {
  characters: number;
  widthBefore: number;
  widthAfter: number;
}

interface Word {
  text: string;
  style: number;
  width: number;
  hangingAtStart: number;
  hangingAtEnd: number;
  divisions: Division[];
  /** Rems of a picture that is taller than the text. */
  height?: number;
  /** What draws a mark or a picture, which is not text. */
  html?: string;
  /** Draws a sample of type at a scale. */
  draw?: ReturnType<typeof measureSample>;
  /** Rems from the edge of a table to the cell that starts here, where its rows run on. */
  cellStart?: number;
  /** Rems of the space before it, in a heading. */
  space?: number;
}

export interface Chunk {
  text: string;
  words: Word[];
  before: Before[];
  slugs: string[];
  /** First word of each entry. */
  entries: number[];
  /** First word of each headword of each entry. One without text has the same as the next. */
  headwords: number[][];
  /** Kinds of the paragraphs, by their first words. */
  paragraphs: Map<number, Kind>;
  /** Slug of the entry or section that a word links to, or the address of a section of the guide. */
  links: Map<number, string>;
  /** Pictures after a word. */
  pictures: Map<number, Picture[]>;
  /** What stands before each cell of each table. */
  tables: number[][];
  /** The lines already planned for columns of `width`. */
  lines: Map<string, Line[]>;
  width: number;
}

/** A place in a chunk: a word, and the characters of it that stand before the place. */
export interface Position {
  word: number;
  offset: number;
}

export interface Line {
  start: Position;
  end: Position;
  /** Rems to add to each space. */
  spacing: number;
  /** Rems from the edge of the column to the text, negative when a mark hangs outside. */
  indent: number;
  /** Rems between the text and its author. */
  authorGap: number;
  /** Rems of its tallest picture. */
  height: number;
}

/** A place where a line may end and the next one start, measured along the paragraph. */
interface Break extends Position {
  end: number;
  endSpaces: number;
  start: number;
  startSpaces: number;
  hangingAtEnd: number;
  indent: number;
  hyphen: boolean;
  /** Whether the author of the text comes next. */
  author: boolean;
  /** Whether the author stands before this place. */
  afterAuthor: boolean;
}

/** The best way found to set a paragraph up to a break. */
interface Route {
  at: Break;
  lines: number;
  /** 0 for a tight last line to 3 for a loose one. */
  fit: number;
  cost: number;
  spacing: number;
  authorGap: number;
  before?: Route;
}

export function startsParagraph({ before }: Chunk, { word, offset }: Position): boolean {
  return !offset && before[word] === 'paragraph';
}

export function startsEntry(chunk: Chunk, { word, offset }: Position): boolean {
  return !offset && chunk.paragraphs.get(word) === 'entry';
}

export function startsLegend(chunk: Chunk, { word, offset }: Position): boolean {
  return !offset && chunk.paragraphs.get(word) === 'legend';
}

function kindOf({ paragraphs }: Chunk, word: number): Kind | undefined {
  let first = word;
  while (first && !paragraphs.has(first)) first--;
  return paragraphs.get(first);
}

/** Whether the whole paragraph around a place is set small. */
export function isSmall(chunk: Chunk, { word }: Position): boolean {
  return isInset(kindOf(chunk, word));
}

function isHeading(kind?: Kind): kind is keyof typeof HEADINGS {
  return kind === 'title' || kind === 'heading';
}

/** Which kind of heading a place stands in, if any. */
export function headingAt(chunk: Chunk, { word }: Position): keyof typeof HEADINGS | undefined {
  const kind = kindOf(chunk, word);
  return isHeading(kind) ? kind : undefined;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** A picture in the colors of the theme, with a size in CSS. */
export function engraving(
  { file, description, scale }: Pick<Picture, 'file' | 'description' | 'scale'>,
  size: string
): string {
  return `<img class="engraving" src="${file}" alt="${escapeHtml(description)}" style="${size};${pictureMasks(file, scale)}">`;
}

/** Pixels in a rem, which follow the font size that the reader chose in the browser. */
export function pixelsPerRem(): number {
  return parseFloat(getComputedStyle(document.documentElement).fontSize);
}

/** Measures each distinct word once, in rems, and breaks lines by adding widths. */
export class Typesetter {
  private context: CanvasRenderingContext2D;
  private words = scales.map(() => new Map<string, Word>());
  private spaces: number[];
  private fonts: string[];
  private measuring = -1;
  private rem = pixelsPerRem();

  constructor(
    family: string,
    /** Size of the type in rems. */
    private size: number,
    /** Rems before the first word of a paragraph. */
    private indent = 0,
    readonly captions?: Typesetter
  ) {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) throw new Error('This browser cannot measure text');
    this.context = context;
    this.fonts = scales.map((scale, style) =>
      [
        style & ITALIC ? 'italic' : 'normal',
        style & (SMALL_CAPS | LANGUAGE) ? 'small-caps' : 'normal',
        style & BOLD ? '700' : '400',
        `${size * scale * this.rem}px`,
        family,
      ].join(' ')
    );
    this.spaces = scales.map((_, style) => this.measure(' ', style));
  }

  private measure(text: string, style: number): number {
    if (this.measuring !== style) {
      this.context.font = this.fonts[style];
      this.measuring = style;
    }
    const drawn = style & LANGUAGE ? text.toLowerCase() : text;
    return this.context.measureText(drawn).width / this.rem;
  }

  private word(marked: string, style: number): Word {
    const pieces = marked.split(SYLLABLE);
    const text = pieces.join('');
    let word = this.words[style].get(text);
    if (!word) {
      const first = text[0];
      const last = text[text.length - 1];
      word = {
        text,
        style,
        width: this.measure(text, style),
        hangingAtStart:
          first in HANGING_AT_START ? HANGING_AT_START[first] * this.measure(first, style) : 0,
        hangingAtEnd: last in HANGING_AT_END ? HANGING_AT_END[last] * this.measure(last, style) : 0,
        divisions: [],
      };
      this.words[style].set(text, word);
    }
    if (pieces.length > 1 && !word.divisions.length) {
      let characters = 0;
      word.divisions = pieces.slice(0, -1).map((piece) => {
        characters += piece.length;
        return {
          characters,
          widthBefore: this.measure(`${text.slice(0, characters)}-`, style),
          widthAfter: this.measure(text.slice(characters), style),
        };
      });
    }
    return word;
  }

  /** A word in small capitals with space after each letter. It is never divided. */
  private headingWord(marked: string, kind: keyof typeof HEADINGS): Word {
    const { style, scale, spacing } = HEADINGS[kind];
    const word = this.word(marked, style);
    const spaced = (width: number, letters: number) =>
      scale * (width + letters * spacing * this.size);
    return {
      ...word,
      width: spaced(word.width, word.text.length),
      space: spaced(this.spaces[style], 1),
      hangingAtStart: 0,
      hangingAtEnd: 0,
      divisions: [],
    };
  }

  /**
   * A mark at a corner of words added after 1913. It takes no room: it is drawn in the space beside
   * the words, or above or below the line where punctuation touches it.
   */
  private corner(mark: string, style: number, touches: boolean, previous?: Word): Word {
    const isEnd = mark === ADDED_END;
    const [name, touching] = isEnd ? ['added-end', 'under'] : ['added', 'over'];
    return {
      text: mark,
      style,
      width: 0,
      hangingAtStart: 0,
      hangingAtEnd: isEnd ? (previous?.hangingAtEnd ?? 0) : 0,
      divisions: [],
      html: `<i class="${touches ? `${name} ${touching}` : name}"></i>`,
    };
  }

  /** The mark of a foreign word, with the space between them. */
  private foreignMark({ text, style }: Word): Word {
    const gap = this.size * (ENDS_IN_STRESS.test(text) ? FOREIGN_GAP_AFTER_STRESS : FOREIGN_GAP);
    return {
      text: FOREIGN,
      style,
      width: gap + this.measure(FOREIGN, style) * FOREIGN_SCALE,
      hangingAtStart: 0,
      hangingAtEnd: 0,
      divisions: [],
      html: `<span class="foreign" style="margin-left:${gap}rem;font-size:${FOREIGN_SCALE}em"><span${attributes[style]}>${FOREIGN}</span></span>`,
    };
  }

  /** A picture in a line, which takes no height from it and shrinks to fit a narrow column. */
  private sign(picture: string, gap: number): Word {
    const [file, pixelsWide, pixelsHigh, description] = picture.split('|');
    const width = Number(pixelsWide) * PICTURE_SCALE;
    const height = Number(pixelsHigh) * PICTURE_SCALE;
    return {
      text: '',
      style: 0,
      width: width + gap,
      hangingAtStart: gap,
      hangingAtEnd: 0,
      divisions: [],
      height,
      html: `<img class="inline align-middle engraving [--color-engraving:currentColor]" src="${file}" alt="${escapeHtml(description)}" style="width:min(${width}rem,var(--column-width) - 2.25rem);margin:${-height / 2}rem 0 ${-height / 2}rem ${gap}rem;${pictureMasks(file)}">`,
    };
  }

  /** A sample of a typeface or of a size of type, which shrinks to fit a narrow column. */
  private sample(html: string): Word {
    const draw = measureSample(html, this.size * SMALL_SCALE);
    return { ...this.word('', 0), ...draw(1), draw };
  }

  read(text: string): Chunk {
    const words: Word[] = [];
    const befores: Before[] = [];
    const slugs: string[] = [];
    const entries: number[] = [];
    const headwords: number[][] = [];
    const links = new Map<number, string>();
    const pictures = new Map<number, Picture[]>();
    const paragraphs = new Map<number, Kind>();
    const tables: number[][] = [];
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
        put(this.foreignMark(words[words.length - 1]));
        isForeign = false;
      }
      if (first === TIE) before = 'tie';
      else if (first === ' ')
        before = before === 'tie' || before === 'paragraph' ? before : 'space';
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
          words.push(this.word('—', 0));
          before = 'space';
          author = -1;
        }
        inCompounds = true;
      } else if (first === CELL) {
        if (!isTable) tables.push([]);
        isTable = true;
        tables[tables.length - 1].push(words.length);
        put({ ...this.word('', SMALL) });
        before = 'nothing';
      } else if (first in STARTED_BY) {
        isTable = false;
        start(first === HEADING && !words.length ? 'title' : STARTED_BY[first]);
        if (first !== QUOTATION && first !== END) inCompounds = false;
      } else if (first === LINK) slug = part.slice(1, -1);
      else if (first === ENTRY) {
        slugs.push(part.slice(1, -1));
        entries.push(words.length);
        headwords.push([words.length]);
      } else if (first === PICTURE) {
        const [, image, caption] = part.split(PICTURE);
        const [file, width, height, description, scale, appendix] = image.split('|');
        if (!this.captions) continue;
        const after = Math.max(0, words.length - 1);
        pictures.set(after, [
          ...(pictures.get(after) ?? []),
          {
            file,
            width: Number(width),
            height: Number(height),
            description,
            scale,
            isInAppendix: Boolean(appendix),
            caption: this.captions.read(caption),
          },
        ]);
      } else if (first >= '\uE000' && first <= '\uE3FF') style = first.charCodeAt(0) - STYLE_BASE;
      else {
        if (!inAuthor && before !== 'paragraph') author = -1;
        const small = isInset(paragraph.kind) ? SMALL : 0;
        if (first === ADDED || first === ADDED_END) {
          if (first === ADDED_END) before = 'nothing';
          const touches = TOUCHES_PUNCTUATION.test(text.slice(index + 1));
          put(this.corner(first, small, touches, words[words.length - 1]));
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
          put(sign.startsWith('<') ? this.sample(sign) : this.sign(sign, gap));
          before = 'nothing';
          continue;
        }
        if (before === 'break' && CLOSES.test(part)) before = 'nothing';
        const { kind } = paragraph;
        const set = style | (inAuthor ? SMALL | ITALIC : small);
        for (const segment of part.split(AFTER_HYPHEN)) {
          if (slug) links.set(words.length, slug);
          put(isHeading(kind) ? this.headingWord(segment, kind) : this.word(segment, set));
          before = 'break';
        }
        if (!ENDS_IN_HYPHEN.test(part)) before = 'nothing';
      }
    }
    closeAuthor();
    return {
      text,
      words,
      before: befores,
      slugs,
      entries,
      headwords,
      paragraphs,
      links,
      pictures,
      tables,
      lines: new Map(),
      width: 0,
    };
  }

  private spaceBefore(word: Word, previous: Word, isSmall: boolean): number {
    return (
      word.space ?? this.spaces[word.style === previous.style ? word.style : isSmall ? SMALL : 0]
    );
  }

  /** Rems from the edge of the column to a line of the paragraph that a word belongs to. */
  private indentOf(chunk: Chunk, word: number, isFirstLine: boolean): number {
    const kind = kindOf(chunk, word);
    if (kind === 'verse' && !isFirstLine) {
      let cell = word;
      while (chunk.before[cell] !== 'paragraph' && chunk.words[cell].cellStart === undefined)
        cell--;
      return this.indent * 2 + (chunk.words[cell].cellStart ?? 0);
    }
    if (isInset(kind)) return kind === 'legend' && isFirstLine ? 0 : this.indent;
    return isFirstLine && kind !== 'rest' && !isHeading(kind) ? this.indent : 0;
  }

  /** Sets the cells of a table below each other, or apart where its rows are wider than the column. */
  private alignTables({ words, before, tables }: Chunk, width: number): void {
    const space = this.spaces[SMALL];
    const cellGap = CELL_GAP * this.size;
    const rowWidth = width - this.indent;
    const inCells = new Set(tables.flat().map((index) => index + 1));
    for (const [index, word] of words.entries()) {
      if (!word.draw) continue;
      const widest = inCells.has(index) ? Infinity : width - BESIDE_SAMPLE;
      Object.assign(word, word.draw(Math.min(1, widest / word.draw(1).width)));
    }
    for (const table of tables) {
      const widths: number[] = [];
      /** Cells of each column that are figures, less four for each other one that is not empty. */
      const figures: number[] = [];
      const totals: number[] = [];
      let column = 0;
      const cells = table.map((index, cell) => {
        column = before[index] === 'paragraph' ? 0 : column + 1;
        let end = index + 1;
        let length = 0;
        for (; end < (table[cell + 1] ?? words.length) && before[end] !== 'paragraph'; end++) {
          const spaced = before[end] === 'space' || before[end] === 'tie';
          length +=
            words[end].width + (spaced ? this.spaceBefore(words[end], words[end - 1], true) : 0);
        }
        widths[column] ??= 0;
        figures[column] ??= 0;
        totals[column] = (totals[column] ?? 0) + length;
        if (length)
          figures[column] += end === index + 2 && FIGURES.test(words[index + 1].text) ? 1 : -4;
        return { index, column, length, span: 1 };
      });
      for (let cell = cells.length - 2; cell >= 0; cell--)
        if (before[cells[cell + 1].index] === 'nothing') cells[cell].span += cells[cell + 1].span;
      const room = (from: number, to: number, gap: number) =>
        widths.slice(from, to).reduce((sum, each) => sum + each + gap, 0);
      for (const { column, length, span } of [...cells].sort((a, b) => a.span - b.span))
        widths[column + span - 1] += Math.max(
          0,
          length + space - room(column, column + span, space)
        );
      // The samples in a table shrink together, so that their sizes still compare.
      const samples = cells.filter(({ length, index }) => length && words[index + 1].draw);
      const sampled = new Set(samples.map(({ column }) => column));
      const excess = room(0, widths.length, cellGap) - cellGap - rowWidth;
      const scale = 1 - excess / Array.from(sampled).reduce((sum, at) => sum + widths[at], 0);
      if (excess > 0 && samples.length) {
        for (const at of sampled) widths[at] *= scale;
        for (const cell of samples) cell.length *= scale;
        for (const { index } of samples)
          Object.assign(words[index + 1], words[index + 1].draw?.(scale));
      }
      const half = rowWidth / 2 - cellGap;
      if (widths.length === 2 && widths[0] <= half && totals[0] > totals[1] * PAIRED)
        widths.fill(half);
      const widestGap = () =>
        Math.min(cellGap, (rowWidth - room(0, widths.length, 0)) / Math.max(1, widths.length - 1));
      let gap = widestGap();
      if (gap < space) {
        const last = widths.length - 1;
        const lengths = cells
          .flatMap(({ column, length }) => (column === last ? [length] : []))
          .sort((a, b) => a - b);
        widths[last] = lengths[Math.floor(lengths.length * SHORT_ROWS)];
        gap = widestGap();
      }
      let x = 0;
      for (const { index, column, length } of cells) {
        if (!column) x = 0;
        const at =
          room(0, column, gap) + (figures[column] >= 0 ? Math.max(0, widths[column] - length) : 0);
        const next = gap >= space ? at - x : before[index] === 'space' ? cellGap : 0;
        const wide = Math.max(0, next - (before[index] === 'space' ? space : 0));
        words[index].width = wide;
        words[index].hangingAtStart = column ? wide : 0;
        words[index].cellStart = gap < space ? 0 : room(0, column, gap);
        words[index].html = `<span class="inline-block" style="width:${wide}rem"></span>`;
        x = Math.max(x, at) + length;
      }
    }
  }

  /** The places from `from` to the end of its paragraph where a line may break. */
  private breaks(chunk: Chunk, from: Position): Break[] {
    const { words, before } = chunk;
    let later = this.indentOf(chunk, from.word, false);
    const indent = startsParagraph(chunk, from) ? this.indentOf(chunk, from.word, true) : later;
    const small = isSmall(chunk, from);
    let afterAuthor = false;
    const breaks: Break[] = [];
    let x = 0;
    let spaces = 0;
    let index = from.word;
    for (; index < words.length; index++) {
      const word = words[index];
      const first = index === from.word;
      if (!first && before[index] === 'paragraph') break;
      if (word.cellStart !== undefined) later = this.indentOf(chunk, index, false);
      const previous = words[index - 1];
      const end = x;
      const endSpaces = spaces;
      const isAuthor = before[index] === 'author';
      if (!first && isAuthor) x += AUTHOR_GAP * this.size;
      else if (!first && (before[index] === 'space' || before[index] === 'tie')) {
        x += this.spaceBefore(word, previous, small);
        spaces++;
      }
      if (first || isAuthor || before[index] === 'space' || before[index] === 'break')
        breaks.push({
          word: index,
          offset: first ? from.offset : 0,
          end,
          endSpaces,
          start: x,
          startSpaces: spaces,
          hangingAtEnd: first ? 0 : previous.hangingAtEnd,
          indent: (first ? indent : later) - (first && from.offset ? 0 : word.hangingAtStart),
          hyphen: before[index] === 'break',
          author: isAuthor,
          afterAuthor,
        });
      afterAuthor ||= isAuthor;
      const divided = first ? from.offset : 0;
      const { widthAfter: textWidth } = word.divisions.find((at) => at.characters === divided) ?? {
        widthAfter: word.width,
      };
      for (const { characters, widthBefore, widthAfter } of word.divisions)
        if (characters > divided)
          breaks.push({
            word: index,
            offset: characters,
            end: x + widthBefore - (word.width - textWidth),
            endSpaces: spaces,
            start: x + textWidth - widthAfter,
            startSpaces: spaces,
            hangingAtEnd: HANGING_AT_END['-'] * this.measure('-', word.style),
            indent: later,
            hyphen: true,
            author: false,
            afterAuthor,
          });
      x += textWidth;
    }
    breaks.push({
      word: index,
      offset: 0,
      end: x,
      endSpaces: spaces,
      start: x,
      startSpaces: spaces,
      hangingAtEnd: words[index - 1].hangingAtEnd,
      indent: 0,
      hyphen: false,
      author: false,
      afterAuthor,
    });
    return breaks;
  }

  /**
   * Breaks the rest of a paragraph where its lines come out most even, by the method of Knuth and
   * Plass. The lines of a heading come out about as long as each other, and those of verse and tables
   * end where their text ends. The first `narrowLines` lines are `narrowWidth` wide. A line ends at
   * `until` if that is a place in the paragraph, and the lines after it are left out.
   */
  lines(
    chunk: Chunk,
    from: Position,
    width: number,
    narrowLines = 0,
    narrowWidth = width,
    until?: Position
  ): Line[] {
    if (chunk.width !== width) {
      chunk.lines.clear();
      this.alignTables(chunk, width);
    }
    chunk.width = width;
    const { word, offset } = from;
    const key = [word, offset, narrowLines, narrowWidth, until?.word, until?.offset].join();
    const lines =
      chunk.lines.get(key) ?? this.plan(chunk, from, width, narrowLines, narrowWidth, until);
    chunk.lines.set(key, lines);
    return lines;
  }

  private plan(
    chunk: Chunk,
    from: Position,
    width: number,
    narrowLines: number,
    narrowWidth: number,
    until?: Position
  ): Line[] {
    const [first, ...breaks] = this.breaks(chunk, from);
    const size = this.size * (isSmall(chunk, from) ? SMALL_SCALE : 1);
    const heading = headingAt(chunk, from);
    const isVerse = kindOf(chunk, from.word) === 'verse';
    const cut = breaks.findIndex(
      ({ word, offset }) => word === until?.word && offset === until.offset
    );
    const final = cut < 0 ? breaks.length - 1 : cut;
    let routes: Route[] = [{ at: first, lines: 0, fit: 1, cost: 0, spacing: 0, authorGap: 0 }];
    for (const [index, at] of breaks.slice(0, final + 1).entries()) {
      const last = index === breaks.length - 1 || at.author;
      const best = new Map<number, Route>();
      const open: Route[] = [];
      for (const before of routes) {
        const { at: start, lines } = before;
        const column = lines < narrowLines ? narrowWidth : width;
        const length = at.end - start.start;
        const room = column + at.hangingAtEnd - start.indent - length;
        const spaces = at.endSpaces - start.startSpaces;
        const spacing = room / Math.max(spaces, 0.01) / size;
        if (spacing < -SHRINK) continue;
        open.push(before);
        const looseness = Math.min(spacing, WIDEST_SPACING * (1 + (2 * room) / column));
        let ratio = last ? 0 : looseness / STRETCH;
        if (spacing < 0) ratio = -spacing / SHRINK;
        else if (heading) ratio = room / column;
        const fit = spacing < 0 && ratio > 0.5 ? 0 : ratio <= 0.5 ? 1 : ratio <= 1 ? 2 : 3;
        let cost = before.cost + (LINE_COST + 100 * ratio ** 3) ** 2;
        if (Math.abs(fit - before.fit) > 1) cost += UNEVEN_COST;
        if (at.hyphen) cost += start.hyphen ? SECOND_HYPHEN_COST : HYPHEN_COST;
        const shortest = SHORTEST_LAST_LINE * column;
        if (start.author || at.author) cost += AUTHOR_ALONE_COST / 2;
        if (last && lines && !start.author && length < shortest)
          cost += SHORT_LAST_LINE_COST * (1.2 - length / shortest);
        const key = Math.min(lines, narrowLines) * 4 + fit;
        if (cost < (best.get(key)?.cost ?? Infinity))
          best.set(key, {
            at,
            lines: lines + 1,
            fit,
            cost,
            spacing:
              spacing > WIDEST_SPACING || ((last || isVerse) && spacing > 0) ? 0 : spacing * size,
            authorGap: start.author
              ? Math.max(0, room)
              : at.afterAuthor && !start.afterAuthor
                ? AUTHOR_GAP * this.size + Math.max(0, room)
                : 0,
            before,
          });
      }
      if (!open.length) {
        const before = cheapest(routes);
        best.set(0, {
          at,
          lines: before.lines + 1,
          fit: 1,
          cost: before.cost + OVERFULL_COST,
          spacing: 0,
          authorGap: 0,
          before,
        });
      }
      routes = index === final ? [...best.values()] : [...open, ...best.values()];
    }
    const lines: Line[] = [];
    for (let route = cheapest(routes); route.before; route = route.before)
      lines.push({
        start: route.before.at,
        end: route.at,
        spacing: route.spacing,
        indent: route.before.at.indent + (route.before.at.author ? route.authorGap : 0),
        authorGap: route.before.at.author ? 0 : route.authorGap,
        height: Math.max(
          0,
          ...chunk.words.slice(route.before.at.word, route.at.word).map(({ height = 0 }) => height)
        ),
      });
    return lines.reverse();
  }

  html(chunk: Chunk, line: Line): string {
    const { words, before, links } = chunk;
    const { start, end, authorGap } = line;
    const inherited = isSmall(chunk, start) ? SMALL : 0;
    let html = '';
    let run = '';
    let runStyle = 0;
    let runSlug = '';
    const finish = () => {
      if (!run) return;
      const styled = attributes[runStyle];
      if (runSlug) {
        const href = runSlug.startsWith('/pronunciation') ? runSlug : hrefOf(runSlug);
        html += `<a href="${href}"${styled}>${run}</a>`;
      } else html += styled ? `<span${styled}>${run}</span>` : run;
      run = '';
    };
    for (let index = start.word; index < end.word + (end.offset ? 1 : 0); index++) {
      const { text: whole, style: sized, html: drawn } = words[index];
      const style = drawn ? runStyle : sized & ~inherited;
      const slug = links.get(index) ?? '';
      const divided = end.offset && index === end.word;
      const from = index === start.word ? start.offset : 0;
      const text =
        from || divided
          ? pieceOf(whole, index, from, divided ? end.offset : whole.length)
          : escapeHtml(whole);
      const spaced = before[index] === 'space' || before[index] === 'tie';
      let space = index > start.word && spaced ? ' ' : '';
      if ((style ^ runStyle) & (OVERLINE | ACCENT)) {
        finish();
        html += endsOf(runStyle) + space;
        if (style & ACCENT) html += quotationMark(words, index, line);
        if (style & OVERLINE)
          html +=
            '<span class="bg-[linear-gradient(currentColor,currentColor)] bg-size-[100%_1px] bg-position-[0_4%] bg-no-repeat">';
        runStyle = style;
        space = '';
      }
      if (index > start.word && before[index] === 'author') {
        finish();
        html += `<span class="inline-block" style="width:${authorGap}rem"> </span>`;
      }
      if (drawn) {
        finish();
        html += space + (slug ? `<a href="${hrefOf(slug)}">${drawn}</a>` : drawn);
      } else if (style === runStyle && slug === runSlug) run += space + text;
      else {
        finish();
        html += space;
        run = text;
        runStyle = style;
        runSlug = slug;
      }
    }
    finish();
    return html + endsOf(runStyle);
  }
}

/** Closes the elements that contain runs of more than one style. */
function endsOf(style: number): string {
  return (style & OVERLINE ? '</span>' : '') + (style & ACCENT ? '</mark>' : '');
}

/** Opens the part in a line of a quotation from the author shown, and tells whether it starts and ends there. */
function quotationMark(words: ReadonlyArray<Word>, index: number, { start, end }: Line): string {
  const isQuoted = (at: number) => (words[at]?.style & ACCENT) > 0;
  const isFirst = index > start.word || (!start.offset && !isQuoted(index - 1));
  let last = index;
  while (isQuoted(last + 1)) last++;
  return `<mark${isFirst ? ' data-first' : ''}${last < end.word ? ' data-last' : ''}>`;
}

/** The part of a divided word on one line. Its letters name the whole word, for a click to look up. */
function pieceOf(text: string, index: number, from: number, to: number): string {
  const runs = Array.from(text.matchAll(/[a-z]+|[^a-z]+/gi), ({ 0: run, index: at }) => {
    const part = run.slice(Math.max(0, from - at), Math.max(0, to - at));
    return part && part !== run && /^[a-z]/i.test(run)
      ? `<span data-word="${run}" data-index="${index}">${part}</span>`
      : escapeHtml(part);
  });
  return runs.join('') + (to < text.length ? '-' : '');
}

function cheapest(routes: ReadonlyArray<Route>): Route {
  return routes.reduce((best, route) => (route.cost < best.cost ? route : best));
}
