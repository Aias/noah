import { env } from 'cloudflare:workers';
import {
  ADDED,
  ADDED_END,
  AUTHOR,
  CELL,
  chunkFor,
  COMPOUND,
  END,
  ENTRY,
  filingKey,
  headwordId,
  LINK,
  NOTE,
  PICTURE,
  QUOTATION,
  SENSE,
  SIGN,
  SYLLABLE,
  SYNONYMS,
  TIE,
  VERSE,
  wordPagesFile,
} from '../app/(dictionary)/format';
import chunks from '../app/data/chunks.json';
import list from '../app/data/words.txt';
import { WordList } from '../app/lib/lookup';
import {
  LATER_TITLE,
  type SearchResult,
  type Synonym,
  type Synonyms,
  type WordPage,
} from '../app/lib/types';

export const words = new WordList(list);
export const entries = new Map(words.entries.values().map((entry) => [entry.slug, entry]));

/** A headword as the API shows it, with the address of its entry on the website. */
export function describe({ key, slug, partsOfSpeech }: SearchResult, place = 0) {
  return {
    id: headwordId(slug, place),
    word: key,
    partOfSpeech: partsOfSpeech[place] || null,
    url: `${env.ORIGIN}/#${encodeURIComponent(slug)}`,
  };
}

/** Finds an entry by its slug, or by a word that leads to it. */
export function findEntry(name: string): SearchResult | undefined {
  return entries.get(name) ?? words.lookUp(name.replaceAll('_', ' '));
}

/** Finds a headword by its id, or the first one of the entry for a word. */
export function findHeadword(text: string) {
  const [name, number = '1'] = text.split('/');
  const entry = findEntry(name);
  const place = Number(number) - 1;
  return entry && place in entry.partsOfSpeech ? describe(entry, place) : undefined;
}

const between = (mark: string) => `${mark}([^${mark}]*)${mark}`;
const PICTURES = new RegExp(between(PICTURE) + `([^${PICTURE}]*)${PICTURE}`, 'g');
const SIGNS = new RegExp(between(SIGN), 'g');
const LINKS = new RegExp(between(LINK), 'g');
const PARAGRAPHS = new RegExp(
  `(?: *[${SENSE}${COMPOUND}${SYNONYMS}${NOTE}${QUOTATION}${VERSE}${END}])+ *`,
  'g'
);

/** The text of a headword as plain text, with a line for each sense, compound and quotation. */
function plainText(text: string): string {
  return text
    .replace(/[\uE000-\uEFFF]/g, '')
    .replaceAll(SYLLABLE, '')
    .replaceAll(TIE, ' ')
    .replace(SIGNS, (_, sign: string) =>
      sign.startsWith('<') ? sign.replace(/<[^>]*>/g, '') : `[${sign.split('|')[3]}]`
    )
    .replace(LINKS, '')
    .replaceAll(ADDED, `[${LATER_TITLE}: `)
    .replaceAll(ADDED_END, ']')
    .replaceAll(CELL, '\t')
    .replace(new RegExp(` ?${between(AUTHOR)}`, 'g'), ' $1')
    .replace(PARAGRAPHS, '\n')
    .replace(/ {2,}/g, ' ')
    .trim();
}

function readFile(file: string): Promise<Response> {
  return env.ASSETS.fetch(new URL(`/text/${file}`, env.ORIGIN));
}

const chunkOf = (slug: string) => chunks[chunkFor(filingKey(slug), chunks)];

export async function readWordPage(slug: string): Promise<WordPage> {
  const file = await readFile(wordPagesFile(chunkOf(slug)));
  return (await file.json<Record<string, WordPage>>())[slug];
}

const NO_SYNONYMS: Synonyms = { synonyms: [], opposites: [], related: [] };

const withIds = (words: Synonym[]) => words.map(({ slug, ...word }) => ({ id: slug, ...word }));

/** Reads an entry and its synonyms from the pieces of the two books that contain them. */
export async function readEntry(word: string) {
  const entry = words.lookUp(word);
  if (!entry) return undefined;
  const chunk = chunkOf(entry.slug);
  const [text, thesaurus] = await Promise.all([
    readFile(chunk.file).then(async (response) => (await response.text()).split(ENTRY)),
    readFile(chunk.synonyms).then((response) => response.json<Record<string, Synonyms>>()),
  ]);
  const headwords = text[text.indexOf(entry.slug) + 1].split('\n');
  return entry.partsOfSpeech.map((_, place) => {
    const headword = describe(entry, place);
    const { synonyms, opposites, related } = thesaurus[headword.id] ?? NO_SYNONYMS;
    return {
      ...headword,
      text: plainText(headwords[place].replace(PICTURES, ' ')),
      pictures: Array.from(headwords[place].matchAll(PICTURES), ([, picture, caption]) => {
        const [file, , , description] = picture.split('|');
        return {
          url: `${env.ORIGIN}${file}`,
          description: plainText(description),
          caption: plainText(caption),
        };
      }),
      synonyms: withIds(synonyms),
      opposites: withIds(opposites),
      related: withIds(related),
    };
  });
}
