import * as z from 'zod';
import { ENTRY, isPlate } from '../app/(dictionary)/format';
import { findPictures, matcher, picturesIn, searchable } from '../app/(dictionary)/pictures';
import { plainText } from '../app/(dictionary)/plain-text';
import authors from '../app/data/authors.json';
import chunks from '../app/data/chunks.json';
import { describe, describePicture, findEntry, findHeadword, readText } from './entries';

export const Limit = z.coerce
  .number()
  .int()
  .min(1)
  .default(50)
  .describe('The most to list. “total” says how many there are.');

/** Finds pictures by their headwords, captions, descriptions and subjects. */
export async function searchPictures(text: string, limit: number) {
  const subjects = await Promise.all(
    chunks
      .filter(({ first }) => isPlate(first))
      .map(async ({ file, headword }) => picturesIn(await readText(file), headword))
  );
  const found = findPictures(subjects.flat(), text);
  return {
    total: found.length,
    illustrations: found.slice(0, limit).map(({ id, file, description, label, subject }) => ({
      ...describePicture(file, description, label),
      subject,
      headword: findHeadword(id),
    })),
  };
}

/** The headwords in the text of an author's quotations, with the definitions that quote the author. */
function headwordsIn(text: string) {
  const [, ...parts] = text.split(ENTRY);
  return parts.flatMap((slug, i) => {
    const entry = i % 2 ? undefined : findEntry(slug);
    if (!entry) return [];
    return parts[i + 1]
      .split('\n')
      .flatMap((line, place) => (line ? { ...describe(entry, place), text: plainText(line) } : []));
  });
}

/** Finds the definitions that quote an author and contain some words. Of several authors with a name, it takes the one quoted most. */
export async function findQuotations(name: string, text: string, limit: number) {
  const isNamed = matcher(name);
  const [author, ...others] = authors
    .filter(({ name }) => isNamed(searchable(name)))
    .sort((a, b) => b.quotations - a.quotations);
  if (!author) return undefined;
  const matches = matcher(text);
  const pieces = await Promise.all(author.chunks.map(({ file }) => readText(file)));
  const found = pieces.flatMap(headwordsIn).filter(({ text }) => matches(searchable(text)));
  return {
    author: author.name,
    others: others.map(({ name }) => name),
    total: found.length,
    headwords: found.slice(0, limit),
  };
}
