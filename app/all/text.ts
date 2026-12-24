import {
  BOLD,
  ENTRY,
  HEADWORD,
  ITALIC,
  LATER,
  LINK,
  MUTED,
  SMALL_CAPS,
  STYLE_BASE,
  STYLE_COUNT,
  SUBSCRIPT,
  SUPERSCRIPT,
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

const STYLE_CLASSES: ReadonlyArray<readonly [number, string]> = [
  [ITALIC, 'italic'],
  [BOLD, 'font-bold'],
  [SMALL_CAPS, 'sc'],
  [MUTED, 'text-muted-foreground'],
  [SUPERSCRIPT, 'align-super text-[0.7em] leading-none'],
  [SUBSCRIPT, 'align-sub text-[0.7em] leading-none'],
  [LATER, 'later'],
  [HEADWORD, 'headword'],
];

const classNames = Array.from({ length: STYLE_COUNT }, (_, style) =>
  STYLE_CLASSES.flatMap(([bit, name]) => (style & bit ? [name] : [])).join(' ')
);

export interface Chunk {
  /** Word number and what stands before it, as `word * 4 + before`. */
  tokens: Uint32Array;
  slugs: string[];
  /** First token of each entry. */
  entries: number[];
  /** Slug that a token links to. */
  links: Map<number, string>;
}

export interface Lines {
  /** First token of each line. */
  starts: Uint32Array;
  count: number;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Measures each distinct word once and breaks lines by adding widths. */
export class Typesetter {
  private context: CanvasRenderingContext2D;
  private words: string[] = [];
  private numbers = classNames.map(() => new Map<string, number>());
  private widths = new Float32Array(1 << 19);
  private styles = new Uint8Array(1 << 19);
  private spaces: Float32Array;
  private fonts: string[];
  private measuring = -1;

  constructor(family: string, size: number) {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) throw new Error('This browser cannot measure text');
    this.context = context;
    this.fonts = classNames.map((_, style) =>
      [
        style & ITALIC ? 'italic' : 'normal',
        style & SMALL_CAPS ? 'small-caps' : 'normal',
        style & BOLD ? '700' : '400',
        `${size * (style & (SUPERSCRIPT | SUBSCRIPT) ? SCRIPT_SCALE : 1)}px`,
        family,
      ].join(' ')
    );
    this.spaces = Float32Array.from(classNames, (_, style) => this.measure(' ', style));
  }

  private measure(text: string, style: number): number {
    if (this.measuring !== style) {
      this.context.font = this.fonts[style];
      this.measuring = style;
    }
    return this.context.measureText(text).width;
  }

  private number(text: string, style: number): number {
    const known = this.numbers[style].get(text);
    if (known !== undefined) return known;
    const number = this.words.length;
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
    return number;
  }

  read(text: string): Chunk {
    const tokens: number[] = [];
    const slugs: string[] = [];
    const entries: number[] = [];
    const links = new Map<number, string>();
    let style = 0;
    let slug = '';
    let before = PARAGRAPH;
    for (const [part] of text.matchAll(
      /\n| +|[\uE000-\uE0FF]|\uF000[^\uF000]*\uF000|\uF001[^\uF001]*\uF001|[^ \n\uE000-\uF001]+/g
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
    return { tokens: Uint32Array.from(tokens), slugs, entries, links };
  }

  break({ tokens }: Chunk, width: number): Lines {
    const { widths, styles, spaces } = this;
    const starts = new Uint32Array(tokens.length);
    let count = 0;
    let lineStart = 0;
    let x = 0;
    let candidate = 0;
    let candidateX = 0;
    let previousStyle = 0;
    for (let token = 0; token < tokens.length; token++) {
      const word = tokens[token] >>> 2;
      const before = tokens[token] & 3;
      const style = styles[word];
      if (before === PARAGRAPH) {
        starts[count++] = lineStart = candidate = token;
        x = 0;
      } else if (before !== JOINED) {
        if (before === SPACE) x += spaces[style === previousStyle ? style : 0];
        candidate = token;
        candidateX = x;
      }
      x += widths[word];
      if (x > width && candidate > lineStart) {
        starts[count++] = lineStart = candidate;
        x -= candidateX;
      }
      previousStyle = style;
    }
    return { starts: starts.slice(0, count), count };
  }

  lineHtml(chunk: Chunk, start: number, end: number): string {
    const { tokens, links } = chunk;
    let html = '';
    let run = '';
    let runStyle = 0;
    let runSlug = '';
    const finish = () => {
      if (!run) return;
      const name = classNames[runStyle];
      if (runSlug) html += `<a href="#${encodeURIComponent(runSlug)}" class="${name}">${run}</a>`;
      else html += name ? `<span class="${name}">${run}</span>` : run;
      run = '';
    };
    for (let token = start; token < end; token++) {
      const word = tokens[token] >>> 2;
      const style = this.styles[word];
      const slug = links.get(token) ?? '';
      const text = escapeHtml(this.words[word]);
      const space = token > start && (tokens[token] & 3) === SPACE ? ' ' : '';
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
    const full = end < tokens.length && (tokens[end] & 3) !== PARAGRAPH;
    return `<div${full ? ' class="[text-align-last:justify]"' : ''}>${html}</div>`;
  }
}
