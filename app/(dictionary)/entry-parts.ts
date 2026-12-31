import type { FoundHeadword } from '~/lib/types';
import {
  ADDED,
  ADDED_END,
  AUTHOR,
  BOLD,
  CELL,
  COMPOUND,
  END,
  LEGEND,
  MUTED,
  NOTE,
  QUOTATION,
  SENSE,
  SMALL,
  STYLE_BASE,
  SYLLABLE,
  SYNONYMS,
  TIE,
  VERSE,
} from './format';
import { PICTURES, withoutSigns } from './plain-text';

/** The parts of an entry that a reader can search by themselves. */
export const PARTS = ['definition', 'etymology', 'quotation'] as const;

export type Part = (typeof PARTS)[number];

/** Whether a headword that a search found has all the words in one part of its entry, if one is given. */
export const isIn =
  (part?: Part) =>
  ({ parts }: Pick<FoundHeadword, 'parts'>): boolean =>
    !part || (parts & (1 << PARTS.indexOf(part))) > 0;

type Kind = 'headword' | Part | 'note';

/** Some words of an entry in one style. */
export interface Run {
  text: string;
  style: number;
  /** Characters before it in the whole entry. */
  at: number;
}

export function textOf(runs: ReadonlyArray<Run>): string {
  return runs.map(({ text }) => text).join('');
}

/** A piece of what an entry says about a headword. */
export interface EntryPart {
  kind: Kind;
  /** The number of the meaning that it belongs to, or an empty text. */
  meaning: string;
  runs: Run[];
}

/** Whether some text has a word in it. */
export function hasWord(text: string): boolean {
  return /\p{L}{2}/u.test(text);
}

/** What starts after each mark. */
const STARTED_BY: Readonly<Record<string, Kind>> = {
  [SENSE]: 'definition',
  [COMPOUND]: 'definition',
  [END]: 'definition',
  [QUOTATION]: 'quotation',
  [SYNONYMS]: 'note',
  [NOTE]: 'note',
  [LEGEND]: 'note',
};
const PIECES = new RegExp(
  `[${Object.keys(STARTED_BY).join('')}]|[\\uE000-\\uE7FF]|[^\\uE000-\\uF010]+`,
  'g'
);
const NOT_SEEN = new RegExp(`[${SYLLABLE}${ADDED}${ADDED_END}]`, 'g');
const SPACES = new RegExp(`[${TIE}${CELL}${VERSE}${AUTHOR}]`, 'g');
/** The forms of a word stand in brackets like its etymology. */
const FORMS =
  /^\[[\uE000-\uE7FF]*(?:imp|p|pl|compar|superl|obs|pres|pr|sing|fem|written|spelt|formerly)\b/i;

/** Whether the words after a headword begin to say what it means. */
function isMeaning({ text, style }: Run): boolean {
  if (!/[\p{L}\p{N}]/u.test(text)) return false;
  return (style & SMALL) > 0 || (!(style & (BOLD | MUTED)) && !/^\W*(?:or|also)\W*$/.test(text));
}

/** Divides the text of a headword, as the files in `/text` contain it, and leaves out its pictures. */
export function partsOf(text: string): EntryPart[] {
  const words = withoutSigns(text.replace(PICTURES, '')).replace(NOT_SEEN, '').replace(SPACES, ' ');
  let part: EntryPart = { kind: 'headword', meaning: '', runs: [] };
  const parts = [part];
  const start = (kind: Kind, meaning = part.meaning) => {
    part = { kind, meaning, runs: [] };
    parts.push(part);
    return part;
  };
  let style = 0;
  /** The etymology or the forms, until their last bracket, and how many are open. */
  let bracketed: Run[] | undefined;
  let depth = 0;
  for (const { 0: piece, index } of words.matchAll(PIECES)) {
    if (piece in STARTED_BY) {
      bracketed = undefined;
      start(STARTED_BY[piece], piece === COMPOUND || piece === SYNONYMS ? '' : undefined);
      continue;
    }
    if (piece >= '\uE000' && piece <= '\uE7FF') {
      style = piece.charCodeAt(0) - STYLE_BASE;
      continue;
    }
    const run = { text: piece, style, at: index };
    if (!bracketed && style === MUTED && piece.startsWith('[') && part.kind !== 'quotation') {
      const around = part.kind === 'headword' ? start('definition') : part;
      bracketed = start(FORMS.test(words.slice(index)) ? 'note' : 'etymology').runs;
      part = around;
      depth = 0;
    }
    if (bracketed) {
      bracketed.push(run);
      depth += piece.split('[').length - piece.split(']').length;
      if (depth <= 0) bracketed = undefined;
      continue;
    }
    if (part.kind === 'headword' && isMeaning(run)) start('definition');
    const isFirst = !part.runs.some(({ text }) => text.trim());
    if (isFirst && style === (BOLD | SMALL) && /^\d+\./.test(piece))
      part.meaning = piece.slice(0, piece.indexOf('.'));
    part.runs.push(run);
  }
  return parts.filter(({ runs }) => runs.length);
}

/** The definitions in the text of a headword. */
export function definitionsIn(text: string): EntryPart[] {
  return partsOf(text).filter(({ kind, runs }) => kind === 'definition' && hasWord(textOf(runs)));
}

export function hasDefinition(text: string, definition: string): boolean {
  return definitionsIn(text).some(({ runs }) => textOf(runs).trim() === definition);
}
