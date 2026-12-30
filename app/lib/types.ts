export type InlineHTML = string;

export const LATER_TITLE = 'Added after 1913';

type HeaderTextKind = 'headword' | 'partOfSpeech' | 'text';

export type HeaderPart =
  | {
      [Kind in HeaderTextKind]: { kind: Kind; text: string; html?: InlineHTML };
    }[HeaderTextKind]
  | { kind: 'pronunciation'; html: InlineHTML }
  | { kind: 'forms'; html: InlineHTML }
  | { kind: 'inline'; html: InlineHTML };

export type InlineBlock =
  | {
      kind: 'text' | 'definition' | 'etymology' | 'forms' | 'usage' | 'label' | 'legend';
      html: InlineHTML;
    }
  | { kind: 'note' | 'synonyms'; html: InlineHTML; ownerSense?: string }
  | { kind: 'figure'; html: InlineHTML; wide: boolean };

export interface Quotation {
  kind: 'quotation';
  html: InlineHTML;
  authors: ReadonlyArray<string>;
  authorsHtml?: Record<number, InlineHTML>;
}

export interface Sense {
  kind: 'sense';
  id?: string;
  number: string;
  numberLater?: boolean;
  content: ReadonlyArray<LexicalBlock>;
}

export interface CompoundForm {
  kind: 'compound';
  id?: string;
  headwords: ReadonlyArray<string>;
  headwordHtml: InlineHTML;
  content: ReadonlyArray<LexicalBlock>;
}

interface LexicalSection {
  kind: 'section';
  content: ReadonlyArray<LexicalBlock>;
}

export type LexicalBlock = InlineBlock | Quotation | Sense | CompoundForm | LexicalSection;

export interface Homograph {
  id?: string;
  headword: string;
  alternateHeadwords: ReadonlyArray<string>;
  pronunciation: string | null;
  partOfSpeech: string | null;
  header: ReadonlyArray<HeaderPart>;
  content: ReadonlyArray<LexicalBlock>;
}

export interface DictionaryEntry {
  key: string;
  slug: string;
  later?: boolean;
  homographs: ReadonlyArray<Homograph>;
}

export interface SearchResult {
  key: string;
  slug: string;
  /** The part of speech of each headword, or an empty string. */
  partsOfSpeech: string[];
}

/** An entry that a reader may be looking up. */
export interface FoundEntry extends SearchResult {
  /** Whether it is only spelled like what was typed. */
  isSimilar: boolean;
}

/** A headword that a search of the full text found. */
export interface FoundHeadword {
  /** Its id, such as "shield/2". */
  slug: string;
  key: string;
  partOfSpeech: string;
  /** The letter that the book has it under. */
  letter: string;
  /** Whether it is a headword of what was typed. */
  isOwn: boolean;
  /** A bit for each of the `PARTS` of an entry that contain all the words. */
  parts: number;
}

/** A headword as the API gives it, with its definition that is near in meaning to a text. */
export interface NearHeadword {
  id: string;
  word: string;
  partOfSpeech: string | null;
  definition: string;
  /** Whether it fits the text, unless the model that decides this didn't answer. */
  fits?: boolean;
}

/**
 * Where a synonym comes from: the book's own list, the word's definition, the entry of the synonym,
 * the dictionaries of Soule (1871) and Ordway (1913), or a likeness between the two definitions.
 */
export type SynonymSource = 'list' | 'definition' | 'entry' | 'soule' | 'ordway' | 'nearest';

export interface Synonym {
  word: string;
  /** The entry of the synonym, if it has one. */
  slug?: string;
  sources: SynonymSource[];
  /** The number of the sense that it stands for. */
  sense?: string;
  /** Says that the word is used this way only in some times or places, such as "Obs." */
  label?: string;
  /** The subject in which the entry of the synonym gives this meaning, such as "Naut." */
  subject?: string;
  /** The address of the meaning in the entry of the synonym, unless it is the first: "bottom/1/8". */
  meaning?: string;
  later?: boolean;
}

export interface Synonyms {
  synonyms: Synonym[];
  opposites: Synonym[];
  /** The words nearest in meaning to a word that has no synonym. */
  related: Synonym[];
}

type WordLink = Pick<SearchResult, 'key' | 'slug'>;

/** What the page of a word shows, and the picture of the word in a shared link. */
export interface WordPage {
  html: InlineHTML;
  /** The first headword as printed. */
  headword: string;
  pronunciation: InlineHTML;
  definition: string;
  /** The address of its first picture. */
  picture?: string;
  previous?: WordLink;
  next?: WordLink;
}
