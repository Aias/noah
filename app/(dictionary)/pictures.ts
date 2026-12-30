import { ENTRY, isPlate, LINK, PICTURE, SYLLABLE, type ChunkSummary } from './format';

/** A picture of the gallery as the search shows it. */
export interface FoundPicture {
  slug: string;
  /** The id of its headword. */
  id: string;
  file: string;
  width: number;
  height: number;
  scale: string;
  label: string;
  description: string;
  subject: string;
}

interface SearchedPicture extends FoundPicture {
  /** Its headword and its caption, then its description and its subject. */
  texts: [string, string];
}

const LINKED = new RegExp(`${LINK}([^${LINK}]*)${LINK}([^${LINK}]*)`);
const MARKS = /[\uE000-\uF8FF]/g;
const HYPHENS = /[-\u2010\u2011]/g;

/** Words for a search to compare, each after a space. One with a hyphen also counts as two. */
export function searchable(text: string): string {
  const letters = text
    .replace(MARKS, '')
    .replaceAll(SYLLABLE, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\p{M}′ˊ’']/gu, '')
    .replaceAll('æ', 'ae')
    .replaceAll('œ', 'oe');
  return ` ${letters.replace(HYPHENS, '')} ${letters}`.replace(/[^a-z0-9]+/g, ' ');
}

function queryWords(text: string) {
  // Index both "dumbbell" and "dumb bell", but let "dumb-bell" ask
  // only for the joined form. A solid spelling has no separate "bell".
  return Array.from(new Set(searchable(text.replace(HYPHENS, '')).trim().split(' ')));
}

/** Tells whether every word of a text starts a word of a `searchable` one. */
export function matcher(text: string): (searched: string) => boolean {
  const words = queryWords(text);
  return (searched) => words.every((word) => searched.includes(` ${word}`));
}

// Try common plurals only when the usual prefix search finds no pictures.
// Match a whole singular word so "cats" cannot bring back a cathedral.
function singularForms(word: string): string[] {
  if (word.length < 4 || !word.endsWith('s') || /(?:ss|is|us)$/.test(word)) return [];
  const forms = [word.slice(0, -1)];
  if (/[^aeiou]ies$/.test(word)) forms.push(word.slice(0, -3) + 'y');
  if (/(?:ss|sh|ch|x|z)es$/.test(word)) forms.push(word.slice(0, -2));
  return forms;
}

/** Reads the pictures in the text of a subject. */
export function picturesIn(text: string, subject: string): SearchedPicture[] {
  const [, , , ...parts] = text.split(ENTRY);
  return parts.flatMap((slug, i) => {
    if (i % 2) return [];
    const [note, image, caption] = parts[i + 1].split(PICTURE);
    const [file, width, height, description, scale] = image.split('|');
    const [, id = '', word = ''] = note.match(LINKED) ?? [];
    return {
      slug,
      id,
      file,
      width: Number(width),
      height: Number(height),
      scale,
      label: caption.replace(MARKS, ''),
      description,
      subject,
      texts: [searchable(`${word} ${caption}`), searchable(`${description} ${subject}`)],
    };
  });
}

/**
 * Finds the pictures that every word of a text starts a word of, those with all of them in the
 * headword or the caption first.
 */
export function findPictures(
  pictures: ReadonlyArray<SearchedPicture>,
  text: string
): FoundPicture[] {
  function collect(matches: (searched: string) => boolean) {
    const named = pictures.filter(({ texts: [name] }) => matches(name));
    const others = pictures.filter(({ texts }) => !matches(texts[0]) && matches(texts.join('')));
    return [...named, ...others];
  }
  const found = collect(matcher(text));
  if (found.length) return found;
  const terms = queryWords(text).map((word) => ({ word, forms: singularForms(word) }));
  if (!terms.some(({ forms }) => forms.length)) return found;
  return collect((searched) =>
    terms.every(
      ({ word, forms }) =>
        searched.includes(` ${word}`) ||
        forms.some((form) => (searched + ' ').includes(` ${form} `))
    )
  );
}

async function readSubject({ file, headword }: ChunkSummary): Promise<SearchedPicture[]> {
  const response = await fetch(`/text/${file}`);
  if (!response.ok) throw new Error(`The pictures of ${headword} did not load`);
  return picturesIn(await response.text(), headword);
}

let reading: Promise<SearchedPicture[]> | undefined;

/** Finds pictures among those that the browser loads for the first search. */
export async function searchPictures(
  text: string,
  index: ReadonlyArray<ChunkSummary>
): Promise<FoundPicture[]> {
  reading ??= Promise.all(index.filter(({ first }) => isPlate(first)).map(readSubject)).then(
    (subjects) => subjects.flat()
  );
  reading.catch(() => (reading = undefined));
  return findPictures(await reading, text);
}
