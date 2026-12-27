import { ENTRY, isPlate, LINK, PICTURE, SYLLABLE, type ChunkSummary } from './format';

/** A picture of the gallery as the search shows it. */
export interface FoundPicture {
  slug: string;
  file: string;
  width: number;
  height: number;
  scale: string;
  label: string;
}

interface SearchedPicture extends FoundPicture {
  /** Its headword and its caption, then its description and its subject. */
  texts: [string, string];
}

const LINKED = new RegExp(`${LINK}[^${LINK}]*${LINK}([^${LINK}]*)`);
const MARKS = /[\uE000-\uF8FF]/g;

/** Words for the search to compare, each after a space. One with a hyphen also counts as two. */
function searchable(text: string): string {
  const letters = text
    .replace(MARKS, '')
    .replaceAll(SYLLABLE, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\p{M}′ˊ’']/gu, '');
  return ` ${letters.replace(/-/g, '')} ${letters}`.replace(/[^a-z0-9]+/g, ' ');
}

async function readSubject({ file, headword }: ChunkSummary): Promise<SearchedPicture[]> {
  const response = await fetch(`/text/${file}`);
  if (!response.ok) throw new Error(`The pictures of ${headword} did not load`);
  const [, , , ...parts] = (await response.text()).split(ENTRY);
  return parts.flatMap((slug, i) => {
    if (i % 2) return [];
    const [note, image, caption] = parts[i + 1].split(PICTURE);
    const [address, width, height, description, scale] = image.split('|');
    const word = note.match(LINKED)?.[1] ?? '';
    return {
      slug,
      file: address,
      width: Number(width),
      height: Number(height),
      scale,
      label: caption.replace(MARKS, ''),
      texts: [searchable(`${word} ${caption}`), searchable(`${description} ${headword}`)],
    };
  });
}

let reading: Promise<SearchedPicture[]> | undefined;

/**
 * Finds the pictures that every word of a text starts a word of, those with all of them in the
 * headword or the caption first.
 */
export async function searchPictures(
  text: string,
  index: ReadonlyArray<ChunkSummary>
): Promise<FoundPicture[]> {
  reading ??= Promise.all(index.filter(({ first }) => isPlate(first)).map(readSubject)).then(
    (subjects) => subjects.flat()
  );
  reading.catch(() => (reading = undefined));
  const words = searchable(text).trim().split(' ');
  const starts = (searched: string) => words.every((word) => searched.includes(` ${word}`));
  const pictures = await reading;
  const named = pictures.filter(({ texts: [name] }) => starts(name));
  const others = pictures.filter(({ texts }) => !starts(texts[0]) && starts(texts.join('')));
  return [...named, ...others];
}
