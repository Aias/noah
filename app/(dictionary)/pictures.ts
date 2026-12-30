import { porterStem } from '~/lib/stemmer';
import { isExact, soughtIn, termsIn } from '~/lib/text-index';
import { ENTRY, isPlate, LINK, PICTURE, type ChunkSummary } from './format';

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
  /** Its headword and its caption, then its description and its subject, as `searchable` writes them. */
  texts: string[];
}

const LINKED = new RegExp(`${LINK}([^${LINK}]*)`);
const MARKS = /[\uE000-\uF8FF]/g;

/** The words of a text for `matcher`, each with its stem, and then those with a hyphen as one. */
export function searchable(text: string): string {
  const plain = text.replace(MARKS, '');
  const joined = plain.match(/\S+-\S+/g)?.map((word) => word.replaceAll('-', '')) ?? [];
  const terms = Array.from(termsIn([plain, ...joined].join(' ')));
  return terms.map(({ word, stems: [stem] }) => ` ${word} =${stem} `).join('');
}

/**
 * Tells how well some texts, the most telling first, fit one of the forms of what a reader typed. The
 * word that fits worst decides. It fits best as it is, then with another ending, then as the start of
 * a longer word, and better the shorter the text is. What is in quotation marks fits only as it is.
 */
export function matcher(forms: ReadonlyArray<string>): (searched: string[]) => number {
  const sought = forms.map((form) =>
    soughtIn(form).map((word) =>
      isExact(word)
        ? Array<string>(3).fill(searchable(word))
        : [` ${word}`, `=${porterStem(word)} `, ` ${word} `]
    )
  );
  return (searched) => {
    const fitOf = (ways: string[]) =>
      Math.max(
        ...searched.map((text, i) => {
          const fit = ways.findLastIndex((way) => text.includes(way)) + 1;
          return fit && fit * searched.length - i + 1 / text.length;
        })
      );
    return Math.max(...sought.map((words) => Math.min(...words.map(fitOf))));
  };
}

/** Reads the pictures of every subject. */
export async function readPictures(
  chunks: ReadonlyArray<ChunkSummary>,
  read: (file: string) => Promise<string>
): Promise<SearchedPicture[]> {
  const subjects = chunks
    .filter(({ first }) => isPlate(first))
    .map(async ({ file, headword }) => picturesIn(await read(file), headword));
  return (await Promise.all(subjects)).flat();
}

/** Reads the pictures in the text of a subject. */
export function picturesIn(text: string, subject: string): SearchedPicture[] {
  const [, , , ...parts] = text.split(ENTRY);
  return parts.flatMap((slug, i) => {
    if (i % 2) return [];
    const [note, image, caption] = parts[i + 1].split(PICTURE);
    const [file, width, height, description, scale] = image.split('|');
    const [, id = ''] = note.match(LINKED) ?? [];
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
      texts: [
        [id, caption],
        [description, subject],
      ].map((texts) => texts.map(searchable).join('\n')),
    };
  });
}

/** Finds the pictures that fit one of the forms of a text, the best first. */
export function findPictures(
  pictures: ReadonlyArray<SearchedPicture>,
  forms: ReadonlyArray<string>
): FoundPicture[] {
  const fitOf = matcher(forms);
  return pictures
    .map((picture) => ({ picture, fit: fitOf(picture.texts) }))
    .filter(({ fit }) => fit)
    .sort((a, b) => b.fit - a.fit)
    .map(({ picture }) => picture);
}
