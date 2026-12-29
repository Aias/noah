import { env } from 'cloudflare:workers';
import * as z from 'zod';
import {
  ADDED,
  ADDED_END,
  AUTHOR,
  CELL,
  chunkFor,
  COMPOUND,
  definitionsFile,
  END,
  ENTRY,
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

let wordList: WordList | undefined;

/** The words of the dictionary, read at the first lookup because Cloudflare limits how long a script takes to start. */
export const words = () => (wordList ??= new WordList(list));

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
  return words().bySlug.get(name) ?? words().lookUp(name.replaceAll('_', ' '));
}

/** Finds the headwords of the entry for a word, or only the one that an id such as "fool/2" names. */
function findHeadwords(text: string) {
  const [name, number] = text.split('/');
  const entry = findEntry(name);
  if (!entry) return [];
  const headwords = entry.partsOfSpeech.map((_, place) => describe(entry, place));
  return number ? headwords.slice(Number(number) - 1, Number(number)) : headwords;
}

/** Finds a headword by its id, or the first one of the entry for a word. */
export function findHeadword(text: string) {
  return findHeadwords(text).at(0);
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
export function plainText(text: string): string {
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

/** A picture as the API shows it. One that is made of letters has no address. */
export function describePicture(file: string, description: string, caption = '') {
  return {
    url: file ? env.ORIGIN + file : null,
    description: plainText(description),
    caption: plainText(caption),
  };
}

/** The pictures of a headword, then those as tall as a line, whose descriptions are only names. */
function picturesOf(text: string) {
  const pictures = Array.from(text.matchAll(PICTURES), ([, picture, caption]) => {
    const [file, , , description] = picture.split('|');
    return describePicture(file, description, caption);
  });
  const inLine = Array.from(text.matchAll(SIGNS), ([, sign]) => sign.split('|'))
    .filter(([file]) => file.startsWith('/illustrations/'))
    .map(([file, , , name]) => describePicture(file, name));
  return [...pictures, ...inLine];
}

function readFile(file: string): Promise<Response> {
  return env.ASSETS.fetch(new URL(`/text/${file}`, env.ORIGIN));
}

export async function readText(file: string): Promise<string> {
  return (await readFile(file)).text();
}

async function readJson<T>(file: string): Promise<Record<string, T>> {
  return (await readFile(file)).json();
}

export async function readWordPage(slug: string): Promise<WordPage> {
  return (await readJson<WordPage>(wordPagesFile(chunks[chunkFor(slug, chunks)])))[slug];
}

const NO_SYNONYMS: Synonyms = { synonyms: [], opposites: [], related: [] };

const withIds = (words: Synonym[]) => words.map(({ slug, ...word }) => ({ id: slug, ...word }));

const Part = z.enum(['definition', 'text', 'illustrations', 'synonyms']);
type Part = z.output<typeof Part>;

export const Parts = z
  .array(Part)
  .default(['text', 'illustrations', 'synonyms'])
  .describe(
    'What to include of each headword: “definition” is the start of its meaning, in about 200 characters, “text” is everything that the entry says, “illustrations” are their addresses and descriptions, and “synonyms” come with the opposites and related words. For many words, include only what you need.'
  );

export const Words = z
  .array(z.string())
  .min(1)
  .max(100)
  .describe(
    'Words to look up. A plural or a tense finds its entry. A word alone means all the headwords of the entry, and an id such as “fool/2” means one of them.'
  );

/** Adds the parts to some headwords from the pieces of the book that contain them. */
export async function readHeadwords(
  headwords: ReadonlyArray<ReturnType<typeof describe>>,
  include: ReadonlyArray<Part>
) {
  const wants = (part: Part) => include.includes(part);
  const pieces = Map.groupBy(headwords, ({ id }) => chunkFor(id.split('/')[0], chunks));
  const read = await Promise.all(
    Array.from(pieces, async ([index, group]) => {
      const chunk = chunks[index];
      const [definitions, entries, thesaurus] = await Promise.all([
        wants('definition') ? readJson<string>(definitionsFile(chunk)) : undefined,
        wants('text') || wants('illustrations') ? readText(chunk.file) : undefined,
        wants('synonyms') ? readJson<Synonyms>(chunk.synonyms) : undefined,
      ]);
      const texts = entries?.split(ENTRY);
      return group.map((headword) => {
        const { id } = headword;
        const [slug, number = '1'] = id.split('/');
        const text = texts?.[texts.indexOf(slug) + 1].split('\n')[Number(number) - 1] ?? '';
        const { synonyms, opposites, related } = thesaurus?.[id] ?? NO_SYNONYMS;
        return {
          ...headword,
          ...(definitions && { definition: definitions[id] }),
          ...(wants('text') && { text: plainText(text.replace(PICTURES, ' ')) }),
          ...(wants('illustrations') && { illustrations: picturesOf(text) }),
          ...(thesaurus && {
            synonyms: withIds(synonyms),
            opposites: withIds(opposites),
            related: withIds(related),
          }),
        };
      });
    })
  );
  const found = new Map(read.flat().map((headword) => [headword.id, headword]));
  return headwords.flatMap(({ id }) => found.get(id) ?? []);
}

/** Looks up any number of words, each headword once. */
export async function lookUpWords(words: ReadonlyArray<string>, include: ReadonlyArray<Part>) {
  const found = new Map(words.flatMap(findHeadwords).map((headword) => [headword.id, headword]));
  return {
    headwords: await readHeadwords(Array.from(found.values()), include),
    unknown: words.filter((word) => !findHeadword(word)),
  };
}
