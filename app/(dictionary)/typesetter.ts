import type { Chunk, Heading, Line, Word } from './chunk';
import {
  ADDED_END,
  BOLD,
  escapeHtml,
  FOREIGN,
  ITALIC,
  LANGUAGE,
  pictureMasks,
  SMALL,
  SMALL_CAPS,
  SYLLABLE,
} from './format';
import { planLines } from './line-breaks';
import type { Position } from './place';
import { readChunk } from './read-chunk';
import { attributes, scales, SMALL_SCALE } from './styles';
import { alignTables } from './tables';
import { measureSample } from './type-sample';

/** Sizes of the type in rems. */
const FONT_SIZE = 0.8125;
const CAPTION_SIZE = 0.6875;
/** Rems before each headword and paragraph, as in the printed book. */
export const INDENT = 0.6875;
/** Rems for each pixel of a picture, in proportion to the smaller type. */
export const PICTURE_SCALE = 0.75 / 16;
const FOREIGN_SCALE = 0.72;
/** Ems between the word and that mark. */
const FOREIGN_GAP = 0.09;
/** Ems between them where the word ends in a stress mark, which looks like the mark. */
const FOREIGN_GAP_AFTER_STRESS = 0.22;
const ENDS_IN_STRESS = /[′ˊ]$/;
/** The capitals and sizes of headings, beside those of the text, and the ems after each letter. */
const HEADINGS: Record<Heading, { style: number; scale: number; spacing: number }> = {
  title: { style: SMALL_CAPS, scale: 1.25 / 0.8125, spacing: 0.12 },
  heading: { style: LANGUAGE, scale: 0.9375 / 0.8125, spacing: 0.08 },
};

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

/** Pixels in a rem, which follow the font size that the reader chose in the browser. */
export function pixelsPerRem(): number {
  return parseFloat(getComputedStyle(document.documentElement).fontSize);
}

/** Measures each distinct word once, in rems, and breaks lines by adding widths. */
export class Typesetter {
  private context: CanvasRenderingContext2D;
  private words = scales.map(() => new Map<string, Word>());
  readonly spaces: number[];
  private fonts: string[];
  private measuring = -1;
  private rem = pixelsPerRem();

  constructor(
    family: string,
    /** Size of the type in rems. */
    readonly size: number,
    /** Rems before the first word of a paragraph. */
    readonly indent = 0,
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

  word(marked: string, style: number): Word {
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
  headingWord(marked: string, kind: Heading): Word {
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
  corner(mark: string, style: number, touches: boolean, previous?: Word): Word {
    const isEnd = mark === ADDED_END;
    const [name, touching] = isEnd ? ['added-end', 'under'] : ['added', 'over'];
    return {
      ...this.word('', style),
      text: mark,
      hangingAtEnd: isEnd ? (previous?.hangingAtEnd ?? 0) : 0,
      html: `<i class="${touches ? `${name} ${touching}` : name}"></i>`,
    };
  }

  /** The mark of a foreign word, with the space between them. */
  foreignMark({ text, style }: Word): Word {
    const gap = this.size * (ENDS_IN_STRESS.test(text) ? FOREIGN_GAP_AFTER_STRESS : FOREIGN_GAP);
    return {
      ...this.word(FOREIGN, style),
      width: gap + this.measure(FOREIGN, style) * FOREIGN_SCALE,
      html: `<span class="foreign" style="margin-left:${gap}rem;font-size:${FOREIGN_SCALE}em"><span${attributes[style]}>${FOREIGN}</span></span>`,
    };
  }

  /** A picture in a line, which takes no height from it and shrinks to fit a narrow column. */
  sign(picture: string, gap: number): Word {
    const [file, pixelsWide, pixelsHigh, description] = picture.split('|');
    const width = Number(pixelsWide) * PICTURE_SCALE;
    const height = Number(pixelsHigh) * PICTURE_SCALE;
    return {
      ...this.word('', 0),
      width: width + gap,
      hangingAtStart: gap,
      height,
      html: `<img class="inline align-middle engraving [--color-engraving:currentColor]" src="${file}" alt="${escapeHtml(description)}" style="width:min(${width}rem,var(--column-width) - 2.25rem);margin:${-height / 2}rem 0 ${-height / 2}rem ${gap}rem;${pictureMasks(file)}">`,
    };
  }

  /** A sample of a typeface or of a size of type, which shrinks to fit a narrow column. */
  sample(html: string): Word {
    const draw = measureSample(html, this.size * SMALL_SCALE);
    return { ...this.word('', 0), ...draw(1), draw };
  }

  /** Rems of the space between two words. */
  spaceBefore(word: Word, previous: Word, isSmall: boolean): number {
    return (
      word.space ?? this.spaces[word.style === previous.style ? word.style : isSmall ? SMALL : 0]
    );
  }
  read(text: string): Chunk {
    return readChunk(text, this);
  }

  /** The lines of the rest of a paragraph, planned once for each width of the column. */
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
      alignTables(chunk, width, this);
    }
    chunk.width = width;
    const { word, offset } = from;
    const key = [word, offset, narrowLines, narrowWidth, until?.word, until?.offset].join();
    const lines =
      chunk.lines.get(key) ?? planLines(chunk, from, width, narrowLines, narrowWidth, until, this);
    chunk.lines.set(key, lines);
    return lines;
  }
}

/** Sets the text of the dictionary in a typeface. */
export function dictionaryTypesetter(family: string): Typesetter {
  return new Typesetter(family, FONT_SIZE, INDENT, new Typesetter(family, CAPTION_SIZE));
}
