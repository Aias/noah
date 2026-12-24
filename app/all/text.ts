import {
  BOLD,
  ENTRY,
  ITALIC,
  LATER,
  LINK,
  MUTED,
  PICTURE,
  SMALL_CAPS,
  STYLE_BASE,
  STYLE_COUNT,
  SUBSCRIPT,
  SUPERSCRIPT,
  SYLLABLE,
} from './format';

/** What stands before a token. A line may break at all of them except `JOINED`. */
const SPACE = 0;
const BREAK = 1;
const JOINED = 2;
const PARAGRAPH = 3;

/** Where a line may break inside a word: after a hyphen or dash that follows a letter. */
const AFTER_HYPHEN = /(?<=[\p{L}\p{M}\p{N}′][-–—/])(?=[^-–—/])/u;
const ENDS_IN_HYPHEN = /[\p{L}\p{M}\p{N}′][-–—/]$/u;

const SCRIPT_SCALE = 0.7;
/** The upright bold is another typeface, whose small letters are taller than those of the text. */
const BOLD_SCALE = 0.88;
/** Lines whose gaps grow no more than this are full enough without dividing a word. */
const TIGHT_SLACK = 1;
/** The least part of its column that the last line of a paragraph fills. */
const SHORTEST_LAST_LINE = 0.25;
/** To lengthen a last line, up to this many lines before it give up part of their width. */
const LINES_BEFORE_LAST = 3;
const SHORTENING_STEP = 0.01;
const MOST_SHORTENING = 0.3;
/** They give up no more words than widens their gaps by this. */
const LOOSEST_SLACK = 8;

const STYLE_CLASSES: ReadonlyArray<readonly [number, string]> = [
  [ITALIC, 'italic'],
  [BOLD, 'font-bold'],
  [SMALL_CAPS, 'sc'],
  [MUTED, 'text-muted-foreground'],
  [SUPERSCRIPT, 'align-super'],
  [SUBSCRIPT, 'align-sub'],
  [LATER, 'later'],
];

const scales = Array.from(
  { length: STYLE_COUNT },
  (_, style) =>
    (style & (SUPERSCRIPT | SUBSCRIPT) ? SCRIPT_SCALE : 1) *
    ((style & (BOLD | ITALIC)) === BOLD ? BOLD_SCALE : 1)
);
const attributes = scales.map((scale, style) => {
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

export interface Chunk {
  /** Word number and what stands before it, as `word * 4 + before`. */
  tokens: Uint32Array;
  slugs: string[];
  /** First token of each entry. */
  entries: number[];
  /** Slug that a token links to. */
  links: Map<number, string>;
  /** Pictures after a token. */
  pictures: Map<number, Picture[]>;
}

/** A place in a chunk: a token, and the characters of it that stand before the place. */
export interface Position {
  token: number;
  offset: number;
}

export interface Line {
  end: Position;
  /** Pixels to add to each space so that the line fills its column. Infinite in a last line. */
  slack: number;
  /** Width of the text without the added pixels. */
  length: number;
}

export function startsParagraph({ tokens }: Chunk, { token, offset }: Position): boolean {
  return !offset && (tokens[token] & 3) === PARAGRAPH;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Measures each distinct word once and breaks lines by adding widths. */
export class Typesetter {
  private context: CanvasRenderingContext2D;
  private words: string[] = [];
  private numbers = scales.map(() => new Map<string, number>());
  private widths = new Float32Array(1 << 19);
  private styles = new Uint8Array(1 << 19);
  /** The places where a word may be divided, last first: characters, width before, width after. */
  private divisions = new Map<number, Array<readonly [number, number, number]>>();
  private spaces: Float32Array;
  private fonts: string[];
  private measuring = -1;

  constructor(
    family: string,
    size: number,
    private captions?: Typesetter
  ) {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) throw new Error('This browser cannot measure text');
    this.context = context;
    this.fonts = scales.map((scale, style) =>
      [
        style & ITALIC ? 'italic' : 'normal',
        style & SMALL_CAPS ? 'small-caps' : 'normal',
        style & BOLD ? '700' : '400',
        `${size * scale}px`,
        family,
      ].join(' ')
    );
    this.spaces = Float32Array.from(scales, (_, style) => this.measure(' ', style));
  }

  private measure(text: string, style: number): number {
    if (this.measuring !== style) {
      this.context.font = this.fonts[style];
      this.measuring = style;
    }
    return this.context.measureText(text).width;
  }

  private number(marked: string, style: number): number {
    const pieces = marked.split(SYLLABLE);
    const text = pieces.join('');
    let number = this.numbers[style].get(text);
    if (number === undefined) {
      number = this.words.length;
      if (number === this.widths.length) {
        const { widths, styles } = this;
        this.widths = new Float32Array(number * 2);
        this.widths.set(widths);
        this.styles = new Uint8Array(number * 2);
        this.styles.set(styles);
      }
      this.widths[number] = this.measure(text, style);
      this.styles[number] = style;
      this.words.push(text);
      this.numbers[style].set(text, number);
    }
    if (pieces.length > 1 && !this.divisions.has(number)) {
      let at = 0;
      this.divisions.set(
        number,
        pieces
          .slice(0, -1)
          .map((piece) => {
            at += piece.length;
            return [
              at,
              this.measure(`${text.slice(0, at)}-`, style),
              this.measure(text.slice(at), style),
            ] as const;
          })
          .reverse()
      );
    }
    return number;
  }

  read(text: string): Chunk {
    const tokens: number[] = [];
    const slugs: string[] = [];
    const entries: number[] = [];
    const links = new Map<number, string>();
    const pictures = new Map<number, Picture[]>();
    let style = 0;
    let slug = '';
    let before = PARAGRAPH;
    for (const [part] of text.matchAll(
      /\n| +|\uF002[^\uF002]*\uF002[^\uF002]*\uF002|[\uE000-\uE0FF]|\uF000[^\uF000]*\uF000|\uF001[^\uF001]*\uF001|[^ \n\uE000-\uF002]+/g
    )) {
      const first = part[0];
      if (first === ' ') before = SPACE;
      else if (first === '\n') {
        style = 0;
        before = PARAGRAPH;
      } else if (first === LINK) slug = part.slice(1, -1);
      else if (first === ENTRY) {
        slugs.push(part.slice(1, -1));
        entries.push(tokens.length);
      } else if (first === PICTURE) {
        const [, image, caption] = part.split(PICTURE);
        const [file, width, height, description] = image.split('|');
        if (!this.captions) continue;
        const after = Math.max(0, tokens.length - 1);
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
        for (const segment of part.split(AFTER_HYPHEN)) {
          if (slug) links.set(tokens.length, slug);
          tokens.push(this.number(segment, style) * 4 + before);
          before = BREAK;
        }
        if (!ENDS_IN_HYPHEN.test(part)) before = JOINED;
      }
    }
    return { tokens: Uint32Array.from(tokens), slugs, entries, links, pictures };
  }

  /** Breaks a line, and gives up some of its words when its paragraph would end in a stray word. */
  line(chunk: Chunk, start: Position, width: number): Line {
    let best = this.fit(chunk, start, width);
    let longest = this.lastLine(chunk, best, width);
    for (
      let part = SHORTENING_STEP;
      longest < SHORTEST_LAST_LINE * width && part < MOST_SHORTENING;
      part += SHORTENING_STEP
    ) {
      const line = this.fit(chunk, start, width, part * width);
      const last = this.lastLine(chunk, line, width, part * width);
      if (last > longest) {
        best = line;
        longest = last;
      }
    }
    return best;
  }

  /**
   * Length of the last line when a paragraph goes on like this, infinite when that line is far off
   * or is this one, and 0 when shortening leaves a line too loose.
   */
  private lastLine(chunk: Chunk, first: Line, width: number, shortened = 0): number {
    let line = first;
    for (let before = 0; before < LINES_BEFORE_LAST && line.slack < Infinity; before++) {
      if (shortened && line.slack > LOOSEST_SLACK) return 0;
      line = this.fit(chunk, line.end, width, shortened);
    }
    return line === first || line.slack < Infinity ? Infinity : line.length;
  }

  /**
   * Fits as much as possible in a line, dividing its last word where that fills it better. The
   * words of a shortened line are still spread over the whole width.
   */
  private fit({ tokens }: Chunk, start: Position, width: number, shortened = 0): Line {
    const { widths, styles, spaces } = this;
    let token = start.token;
    let word = tokens[token] >>> 2;
    let previousStyle = styles[word];
    let x =
      this.divisions.get(word)?.find(([characters]) => characters === start.offset)?.[2] ??
      widths[word];
    let gaps = 0;
    let end = 0;
    let endX = 0;
    let endGaps = 0;
    for (token++; token < tokens.length; token++) {
      word = tokens[token] >>> 2;
      const before = tokens[token] & 3;
      const style = styles[word];
      if (before === PARAGRAPH) break;
      if (before !== JOINED) {
        end = token;
        endX = x;
        endGaps = gaps;
      }
      const gap = before === SPACE ? spaces[style === previousStyle ? style : 0] : 0;
      if (gap) gaps++;
      x += gap + widths[word];
      if (x > width - shortened && end) {
        const slack = (width - endX) / endGaps;
        if (!(slack <= TIGHT_SLACK) && token === end)
          for (const [offset, divided] of this.divisions.get(word) ?? []) {
            const length = x - widths[word] + divided;
            if (length <= width - shortened)
              return { end: { token, offset }, slack: (width - length) / gaps, length };
          }
        return { end: { token: end, offset: 0 }, slack, length: endX };
      }
      previousStyle = style;
    }
    return { end: { token, offset: 0 }, slack: Infinity, length: x };
  }

  lines(chunk: Chunk, width: number): string[] {
    const html: string[] = [];
    for (let start = { token: 0, offset: 0 }; start.token < chunk.tokens.length;) {
      const { end } = this.line(chunk, start, width);
      html.push(this.html(chunk, start, end));
      start = end;
    }
    return html;
  }

  html(chunk: Chunk, start: Position, end: Position): string {
    const { tokens, links } = chunk;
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
    for (let token = start.token; token < end.token + (end.offset ? 1 : 0); token++) {
      const word = tokens[token] >>> 2;
      const style = this.styles[word];
      const slug = links.get(token) ?? '';
      const divided = end.offset && token === end.token;
      const text = escapeHtml(
        this.words[word].slice(
          token === start.token ? start.offset : 0,
          divided ? end.offset : undefined
        ) + (divided ? '-' : '')
      );
      const space = token > start.token && (tokens[token] & 3) === SPACE ? ' ' : '';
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
