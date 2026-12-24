import {
  AUTHOR,
  BOLD,
  COMPOUND,
  END,
  ENTRY,
  ITALIC,
  LATER,
  LINK,
  MUTED,
  NOTE,
  PICTURE,
  QUOTATION,
  SENSE,
  SMALL,
  SMALL_CAPS,
  STYLE_BASE,
  STYLE_COUNT,
  SUBSCRIPT,
  SUPERSCRIPT,
  SYLLABLE,
  SYNONYMS,
  TIE,
  VERSE,
} from './format';
import { typography } from './typography';

/** Where a line may break inside a word: after a hyphen or dash that follows a letter. */
const AFTER_HYPHEN = /(?<=[\p{L}\p{M}\p{N}′][-–—/])(?=[^-–—/])/u;
const ENDS_IN_HYPHEN = /[\p{L}\p{M}\p{N}′][-–—/]$/u;

const SCRIPT_SCALE = 0.7;
/** The upright bold is another typeface, whose small letters are taller than those of the text. */
const BOLD_SCALE = 0.88;
/** The size of quotations and notes beside that of the text. */
export const SMALL_SCALE = 0.6875 / 0.8125;
/** Ems between a text and its author. */
const AUTHOR_GAP = 1.5;
/** Longer names than this run on after the text. */
const LONGEST_AUTHOR = 40;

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
  '‖': 1,
  '‘': 0.6,
  '“': 0.6,
  '—': 0.25,
  '(': 0.15,
  '[': 0.15,
};

const STYLE_CLASSES: ReadonlyArray<readonly [number, string]> = [
  [ITALIC, 'italic'],
  [BOLD, 'font-bold'],
  [SMALL_CAPS, 'sc'],
  [MUTED, 'text-muted-foreground'],
  [SUPERSCRIPT, 'align-super'],
  [SUBSCRIPT, 'align-sub'],
  [LATER, 'added'],
];

const scales = Array.from(
  { length: STYLE_COUNT },
  (_, style) =>
    (style & SMALL ? SMALL_SCALE : 1) *
    (style & (SUPERSCRIPT | SUBSCRIPT) ? SCRIPT_SCALE : 1) *
    ((style & (BOLD | ITALIC)) === BOLD ? BOLD_SCALE : 1)
);
const attributes = scales.slice(0, SMALL).map((scale, style) => {
  const names = STYLE_CLASSES.flatMap(([bit, name]) => (style & bit ? [name] : []));
  return (
    (names.length ? ` class="${names.join(' ')}"` : '') +
    (scale === 1 ? '' : ` style="font-size:${scale}em"`)
  );
});

export interface Picture {
  file: string;
  width: number;
  height: number;
  description: string;
  caption: Chunk;
}

/** What stands before a word. A line may break at a space or a break. */
type Before = 'space' | 'break' | 'tie' | 'nothing' | 'paragraph' | 'author';

/** The rest of a paragraph stands after a quotation, without an indent. */
type Kind = 'entry' | 'text' | 'rest' | 'quotation' | 'verse' | 'note';

/** The lines of a quotation, measured without the breaks that a narrow column needs. */
interface Quotation {
  longest: number;
  last: number;
  author: number;
}

export interface Paragraph {
  kind: Kind;
  quotation?: Quotation;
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
}

export interface Chunk {
  words: Word[];
  before: Before[];
  slugs: string[];
  /** First word of each entry. */
  entries: number[];
  /** Paragraphs by their first words. */
  paragraphs: Map<number, Paragraph>;
  /** Slug that a word links to. */
  links: Map<number, string>;
  /** Pictures after a word. */
  pictures: Map<number, Picture[]>;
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
  return !offset && chunk.paragraphs.get(word)?.kind === 'entry';
}

export function isSmall({ words }: Chunk, { word }: Position): boolean {
  return (words[word].style & SMALL) > 0;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
        style & SMALL_CAPS ? 'small-caps' : 'normal',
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
    return this.context.measureText(text).width / this.rem;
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

  read(text: string): Chunk {
    const words: Word[] = [];
    const befores: Before[] = [];
    const slugs: string[] = [];
    const entries: number[] = [];
    const links = new Map<number, string>();
    const pictures = new Map<number, Picture[]>();
    const paragraphs = new Map<number, Paragraph>();
    const isOwn = typography.quotations !== 'In the paragraph';
    const starting: Record<string, Kind | undefined> = {
      [SENSE]: typography.senses === 'New line' ? 'text' : undefined,
      [SYNONYMS]: typography.compounds === 'Run on' ? undefined : 'text',
      [NOTE]: isOwn ? 'note' : undefined,
      [QUOTATION]: isOwn ? 'quotation' : undefined,
      [END]: isOwn ? 'rest' : undefined,
    };
    let style = 0;
    let slug = '';
    let before: Before = 'paragraph';
    let paragraph: Paragraph = { kind: 'entry' };
    let inQuotation = false;
    /** First words of the lines of the quotation being read. */
    let verses: number[] = [];
    /** First word of the author being read, or of the last one that ended the text. */
    let author = -1;
    let inAuthor = false;
    let inCompounds = false;
    const start = (next: Kind) => {
      closeAuthor();
      before = 'paragraph';
      paragraph = { kind: next };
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
    const closeQuotation = () => {
      const [first] = verses;
      if (first === undefined) return;
      const widths = verses.map((from, index) =>
        this.lineWidth(words, befores, from, verses[index + 1])
      );
      const at = befores.indexOf('author', first);
      const quotation = {
        longest: Math.max(...widths.map(({ text }) => text)),
        last: widths[widths.length - 1].text,
        author: at < 0 ? 0 : widths[widths.length - 1].author,
      };
      for (const from of verses)
        paragraphs.set(from, { kind: verses.length > 1 ? 'verse' : 'quotation', quotation });
      verses = [];
    };
    for (const [part] of text.matchAll(
      /\n| +|\u00A0|\uF002[^\uF002]*\uF002[^\uF002]*\uF002|[\uE000-\uE0FF]|\uF000[^\uF000]*\uF000|\uF001[^\uF001]*\uF001|[\uF003-\uF00A]|[^ \n\u00A0\uE000-\uF00A]+/g
    )) {
      const first = part[0];
      if (first === TIE) before = 'tie';
      else if (first === ' ')
        before = before === 'tie' || before === 'paragraph' ? before : 'space';
      else if (first === '\n') {
        style = 0;
        inCompounds = false;
        start('entry');
      } else if (first === AUTHOR) {
        inAuthor = !inAuthor;
        if (inAuthor) {
          author = typography.authors === 'Right edge' ? words.length : -1;
          if (before !== 'paragraph') before = 'space';
        }
      } else if (first === VERSE) {
        if (isOwn) start('quotation');
        else before = 'space';
      } else if (first === COMPOUND) {
        if (
          typography.compounds === 'New line' ||
          (typography.compounds === 'One paragraph' && !inCompounds)
        )
          start('text');
        else if (before !== 'paragraph') {
          befores.push('space');
          words.push(this.word('—', 0));
          before = 'space';
          author = -1;
        }
        inCompounds = true;
      } else if (first in starting) {
        const next = starting[first];
        if (next) start(next);
        else before = 'space';
        if (first !== QUOTATION && first !== END) inCompounds = false;
        if (first === QUOTATION) inQuotation = true;
        else if (first === END) {
          closeQuotation();
          inQuotation = false;
        }
      } else if (first === LINK) slug = part.slice(1, -1);
      else if (first === ENTRY) {
        slugs.push(part.slice(1, -1));
        entries.push(words.length);
      } else if (first === PICTURE) {
        const [, image, caption] = part.split(PICTURE);
        const [file, width, height, description] = image.split('|');
        if (!this.captions) continue;
        const after = Math.max(0, words.length - 1);
        pictures.set(after, [
          ...(pictures.get(after) ?? []),
          {
            file,
            width: Number(width),
            height: Number(height),
            description,
            caption: this.captions.read(caption),
          },
        ]);
      } else if (first >= '\uE000' && first <= '\uE0FF') style = first.charCodeAt(0) - STYLE_BASE;
      else {
        if (!inAuthor && before !== 'paragraph') author = -1;
        if (before === 'paragraph') {
          paragraphs.set(words.length, paragraph);
          if (paragraph.kind === 'quotation') verses.push(words.length);
        }
        let set = style;
        if (inQuotation && typography.quotationType === 'Upright')
          set = inAuthor ? style | ITALIC : style & MUTED ? style & ~ITALIC : style;
        const { kind } = paragraph;
        if (typography.size === 'Smaller' && (kind === 'quotation' || kind === 'note'))
          set |= SMALL;
        for (const segment of part.split(AFTER_HYPHEN)) {
          if (slug) links.set(words.length, slug);
          words.push(this.word(segment, set));
          befores.push(before);
          before = 'break';
        }
        if (!ENDS_IN_HYPHEN.test(part)) before = 'nothing';
      }
    }
    closeAuthor();
    return {
      words,
      before: befores,
      slugs,
      entries,
      paragraphs,
      links,
      pictures,
      lines: new Map(),
      width: 0,
    };
  }

  private spaceBefore(word: Word, previous: Word): number {
    return this.spaces[word.style === previous.style ? word.style : word.style & SMALL];
  }

  /** The widths of the words from `from` to `to` on one line, up to the author and after. */
  private lineWidth(
    words: ReadonlyArray<Word>,
    before: ReadonlyArray<Before>,
    from: number,
    to = words.length
  ): { text: number; author: number } {
    const widths = { text: 0, author: 0 };
    let part: keyof typeof widths = 'text';
    for (let index = from; index < to; index++) {
      if (before[index] === 'author') part = 'author';
      else if (index > from && (before[index] === 'space' || before[index] === 'tie'))
        widths[part] += this.spaceBefore(words[index], words[index - 1]);
      widths[part] += words[index].width;
    }
    return widths;
  }

  /** Rems from the edge of the column to the first line of a paragraph. */
  private indentOf({ kind, quotation }: Paragraph, width: number): number {
    if (!quotation) return kind === 'rest' ? 0 : this.indent;
    const { longest, last, author } = quotation;
    const isCentered = typography.quotations === 'Own lines, centered';
    const beside = author ? width - last - author - AUTHOR_GAP * this.size : Infinity;
    const isLine = kind === 'quotation' && beside >= this.indent;
    if (longest > width - this.indent || (kind === 'quotation' && !isLine)) return this.indent;
    const indent = isCentered ? (width - longest) / 2 : this.indent * 2;
    return Math.min(indent, beside >= this.indent ? beside : indent, width - longest);
  }

  /** The places from `from` to the end of its paragraph where a line may break. */
  private breaks(chunk: Chunk, from: Position, width: number): Break[] {
    const { words, before, paragraphs } = chunk;
    const paragraph = from.offset ? undefined : paragraphs.get(from.word);
    let afterAuthor = false;
    const breaks: Break[] = [];
    let x = 0;
    let spaces = 0;
    let index = from.word;
    for (; index < words.length; index++) {
      const word = words[index];
      const first = index === from.word;
      if (!first && before[index] === 'paragraph') break;
      const previous = words[index - 1];
      const end = x;
      const endSpaces = spaces;
      const isAuthor = before[index] === 'author';
      if (!first && isAuthor) x += AUTHOR_GAP * this.size;
      else if (!first && (before[index] === 'space' || before[index] === 'tie')) {
        x += this.spaceBefore(word, previous);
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
          indent:
            (first && paragraph ? this.indentOf(paragraph, width) : 0) -
            (first && from.offset ? 0 : word.hangingAtStart),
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
            indent: 0,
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
   * Plass. The first `narrowLines` lines are `narrowWidth` wide. A line ends at `until` if that is a
   * place in the paragraph, and the lines after it are left out.
   */
  lines(
    chunk: Chunk,
    from: Position,
    width: number,
    narrowLines = 0,
    narrowWidth = width,
    until?: Position
  ): Line[] {
    if (chunk.width !== width) chunk.lines.clear();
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
    const [first, ...breaks] = this.breaks(chunk, from, narrowLines ? narrowWidth : width);
    const size = this.size * (isSmall(chunk, from) ? SMALL_SCALE : 1);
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
        const ratio = spacing < 0 ? -spacing / SHRINK : last ? 0 : looseness / STRETCH;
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
            spacing: spacing > WIDEST_SPACING || (last && spacing > 0) ? 0 : spacing * size,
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
      });
    return lines.reverse();
  }

  html({ words, before, links }: Chunk, { start, end, authorGap }: Line): string {
    let html = '';
    let run = '';
    let runStyle = 0;
    let runSlug = '';
    const finish = () => {
      if (!run) return;
      const styled = attributes[runStyle];
      if (runSlug) html += `<a href="#${encodeURIComponent(runSlug)}"${styled}>${run}</a>`;
      else html += styled ? `<span${styled}>${run}</span>` : run;
      run = '';
    };
    for (let index = start.word; index < end.word + (end.offset ? 1 : 0); index++) {
      const { text: whole, style: sized } = words[index];
      const style = sized & ~SMALL;
      const slug = links.get(index) ?? '';
      const divided = end.offset && index === end.word;
      const from = index === start.word ? start.offset : 0;
      const text =
        from || divided
          ? pieceOf(whole, index, from, divided ? end.offset : whole.length)
          : escapeHtml(whole);
      const spaced = before[index] === 'space' || before[index] === 'tie';
      const space = index > start.word && spaced ? ' ' : '';
      if (index > start.word && before[index] === 'author') {
        finish();
        html += `<span class="inline-block" style="width:${authorGap}rem"> </span>`;
      }
      if (style === runStyle && slug === runSlug) run += space + text;
      else {
        finish();
        html += space;
        run = text;
        runStyle = style;
        runSlug = slug;
      }
    }
    finish();
    return html;
  }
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
