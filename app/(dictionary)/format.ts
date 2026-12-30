/** Bits of a text style. A style switch is one private-use character, `STYLE_BASE + bits`. */
export const ITALIC = 1;
export const BOLD = 2;
export const SMALL_CAPS = 4;
export const MUTED = 8;
export const SUPERSCRIPT = 16;
export const SUBSCRIPT = 32;
/** The smaller type of quotations, notes, labels and numbers. */
export const SMALL = 64;
/** The initials of a language, in small capitals throughout. */
export const LANGUAGE = 128;
/** A bar over the letters, as in a root or a vinculum. */
export const OVERLINE = 256;
/** Words that stand out: the quotations from the author whose pages these are, or "[App.]" in the gallery. */
export const ACCENT = 512;
/** A number that is smaller than the text around it, whatever its size. */
export const SMALLER = 1024;
export const STYLE_BASE = 0xe000;
export const STYLE_COUNT = 2048;

/**
 * Surrounds the slug that the following text links to, or the address of a section of the guide.
 * An empty slug ends the link.
 */
export const LINK = '\uF000';
/** Surrounds the slug of an entry or a section, before its first paragraph. */
export const ENTRY = '\uF001';

/** Surrounds what describes a picture, such as its file and size, then its caption. */
export const PICTURE = '\uF002';

/** Start the paragraphs inside an entry: a sense, a compound, a list of synonyms, a note, a quotation. */
export const SENSE = '\uF003';
export const COMPOUND = '\uF004';
export const SYNONYMS = '\uF005';
export const NOTE = '\uF006';
export const QUOTATION = '\uF007';
/** Ends a line of verse. */
export const VERSE = '\uF008';
/** Surrounds the author of the text before it. */
export const AUTHOR = '\uF009';
/** Longer names than this run on after the text. */
export const LONGEST_AUTHOR = 40;
/** Ends a quotation or a note. */
export const END = '\uF00A';
/** Surround words added after 1913. */
export const ADDED = '\uF00B';
export const ADDED_END = '\uF00C';
/** Punctuation right after a mark of added words, which leaves no space there to draw the mark in. */
export const TOUCHES_PUNCTUATION =
  /^(?:[\uE000-\uE7FF]|\uF000[^\uF000]*\uF000)*[.,;:?!\p{Pe}\p{Pf}]/u;
/** Surrounds a type sample, or the file, size and description of a picture, that stands in a line like a word. */
export const SIGN = '\uF00D';
/** Starts a cell in a row of a table. */
export const CELL = '\uF00E';
/** Starts a heading. The first in a section is its title. */
export const HEADING = '\uF00F';
/** Starts a list of the parts that letters or numbers mark in the picture before it. */
export const LEGEND = '\uF010';

/** Where a word may be divided. Written only where the word first appears in a chunk. */
export const SYLLABLE = '\u00AD';

/** A space where a line may not break. */
export const TIE = '\u00A0';

/**
 * Stands before a foreign word in the book and in the text, and is drawn small and raised after it.
 * The explanatory notes print the mark itself, with a space after it.
 */
export const FOREIGN = '‖';

/** Ties the dots of an ellipsis to each other. */
export function tieDots(text: string): string {
  return text.replace(/\. (?=\.)/g, `.${TIE}`);
}

/** The styles of a picture: its ink, the outline of what it shows, and the notes of its scale, for the dark theme to color. */
export function pictureMasks(file: string, scale = ''): string {
  return `--ink:url(${file});--outline:url(${file.replace('illustrations', 'outlines')});--scale:${scale}`;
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
  { file, description, scale }: { file: string; description: string; scale: string },
  size: string
): string {
  return `<img class="engraving" src="${file}" alt="${escapeHtml(description)}" style="${size};${pictureMasks(file, scale)}">`;
}

/** Puts a word joiner after the hyphen of a suffix, where a browser would end a line. */
export function tieSuffixes(html: string): string {
  return html.replace(/(?<=[\s(“]|<\w[^>]*>)-(?=\p{L})/gu, '-\u2060');
}

export interface ChunkSummary {
  /** Filing key of the first entry, or the slug of a section. */
  first: string;
  /** The first entry, or the title of a section. */
  headword: string;
  characters: number;
  /** The file in `/text` that contains it. */
  file: string;
}

export interface DictionaryChunk extends ChunkSummary {
  /** The file in `/text` with the synonyms of each headword. */
  synonyms: string;
  /** The same entries in the thesaurus. */
  thesaurus: Pick<ChunkSummary, 'characters' | 'file'>;
}

/** The file in `/text` with the `WordPage` of each entry in a chunk. */
export function wordPagesFile({ file }: Pick<ChunkSummary, 'file'>): string {
  return file.replace('.txt', '.json');
}

/** The file in `/text` with the short definition of each headword in a chunk. */
export function definitionsFile({ file }: Pick<ChunkSummary, 'file'>): string {
  return file.replace('.txt', '-definitions.json');
}

/** Identifies a headword by its place in the entry: `dissemble`, then `dissemble/2`. */
export function headwordId(slug: string, place: number): string {
  return place ? `${slug}/${place + 1}` : slug;
}

/** Whether a slug names a place outside the entries, as "/roots/36" does. */
export function isSection(slug: string): boolean {
  return slug.startsWith('/');
}

/** The section of the pictures by subject, which contains one for each subject. */
export const GALLERY = '/illustrations';

/** Whether a slug names a subject of the gallery, as "/illustrations/birds" does, or a picture in it. */
export function isPlate(slug: string): boolean {
  return slug.startsWith(`${GALLERY}/`);
}

/** Whether a slug names a place in the gallery. */
export function isInGallery(slug: string): boolean {
  return slug === GALLERY || isPlate(slug);
}

/** Starts the slug of an author whose quotations have pages, as in "/authors/john_dryden". */
export const AUTHORS = '/authors/';

/** Starts the slug of a label whose meanings have pages, as in "/labels/nautical". */
export const LABELS = '/labels/';

/** Starts the slug of a label in the list of abbreviations. */
export const ABBREVIATIONS = '/abbreviations/';

/** The address of an entry or a section. */
export function hrefOf(slug: string): string {
  return `#${encodeURIComponent(slug).replace(/%2F/g, '/')}`;
}

export const ALPHABET = Array.from('abcdefghijklmnopqrstuvwxyz');

/** Alphabetical order as printed: letters only, so "-able" stands beside "Able". */
export function filingKey(word: string): string {
  return word
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '');
}

/** The chunk that an entry or a section stands in, or would if there were one. */
export function chunkFor(slug: string, index: ReadonlyArray<ChunkSummary>): number {
  const key = filingKey(slug);
  const chunk = index.findLastIndex(({ first }) =>
    isSection(slug)
      ? slug === first || slug.startsWith(`${first}/`)
      : !isSection(first) && first <= key
  );
  return Math.max(0, chunk);
}
