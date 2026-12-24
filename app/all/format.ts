/** Bits of a text style. A style switch is one private-use character, `STYLE_BASE + bits`. */
export const ITALIC = 1;
export const BOLD = 2;
export const SMALL_CAPS = 4;
export const MUTED = 8;
export const SUPERSCRIPT = 16;
export const SUBSCRIPT = 32;
export const LATER = 64;
export const HEADWORD = 128;
export const STYLE_BASE = 0xe000;
export const STYLE_COUNT = 256;

/** Surrounds the slug that the following text links to. An empty slug ends the link. */
export const LINK = '\uF000';
/** Surrounds the slug of an entry, before its first paragraph. */
export const ENTRY = '\uF001';

export interface ChunkSummary {
  /** Filing key of the first entry. */
  first: string;
  headword: string;
  characters: number;
}

/** Alphabetical order as printed: letters only, so "-able" stands beside "Able". */
export function filingKey(word: string): string {
  return word
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '');
}
