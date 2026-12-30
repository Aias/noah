import * as z from 'zod';
import { isIn, PARTS, type Part } from '../app/(dictionary)/entry-parts';
import { ENTRY } from '../app/(dictionary)/format';
import { findPictures, matcher, readPictures, searchable } from '../app/(dictionary)/pictures';
import { plainText } from '../app/(dictionary)/plain-text';
import authors from '../app/data/authors.json';
import chunks from '../app/data/chunks.json';
import summary from '../app/data/text-index.json';
import { TextIndex } from '../app/lib/text-index';
import {
  describe,
  describePicture,
  findEntry,
  findHeadword,
  readHeadwords,
  readText,
  words,
  type ListParts,
} from './entries';

export const Limit = z.coerce
  .number()
  .int()
  .min(1)
  .default(50)
  .describe('The most to list. “total” says how many there are.');

export const TextPart = z
  .enum(PARTS)
  .optional()
  .describe('The part of the entry that contains the words. Without it, any part does.');

/** Finds the headwords whose entries contain some words. */
export async function searchText(
  text: string,
  part: Part | undefined,
  include: z.output<typeof ListParts>,
  limit: number
) {
  const { headwords, missing, shown, common, similar } = await new TextIndex(
    summary,
    words(),
    readText
  ).search(text);
  const found = headwords.filter(isIn(part));
  const listed = found.slice(0, limit).flatMap(({ slug }) => findHeadword(slug) ?? []);
  return {
    total: found.length,
    missing,
    shown,
    common,
    similar,
    headwords: include.length ? await readHeadwords(listed, include) : listed,
  };
}

/** Finds pictures by their headwords, captions, descriptions and subjects. */
export async function searchPictures(text: string, limit: number) {
  const found = findPictures(await readPictures(chunks, readText), words().formsOf(text));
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

/** Finds the definitions that quote an author and contain some words. Of several authors with a name, it takes the one quoted most, and those whose names only start with it come last. */
export async function findQuotations(name: string, text: string, limit: number) {
  const fitOf = matcher([name]);
  const [author, ...others] = authors
    .map((author) => ({ ...author, fit: Math.floor(fitOf([searchable(author.name)])) }))
    .filter(({ fit }) => fit)
    .sort((a, b) => b.fit - a.fit || b.quotations - a.quotations);
  if (!author) return undefined;
  const matches = matcher(words().formsOf(text));
  const pieces = await Promise.all(author.chunks.map(({ file }) => readText(file)));
  const found = pieces.flatMap(headwordsIn).filter(({ text }) => matches([searchable(text)]));
  return {
    author: author.name,
    others: others.map(({ name }) => name),
    total: found.length,
    headwords: found.slice(0, limit),
  };
}
