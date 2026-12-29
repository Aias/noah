import { noul, TypeSafeClient } from '@typesafe-ai/sdk';
import { env } from 'cloudflare:workers';
import * as z from 'zod';
import { definitionsIn, textOf } from '../app/(dictionary)/entry-parts';
import { chunkFor } from '../app/(dictionary)/format';
import { headwordIn } from '../app/(dictionary)/read-headword';
import chunks from '../app/data/chunks.json';
import summary from '../app/data/text-index.json';
import { MeaningIndex } from '../app/lib/meaning-index';
import { termsIn } from '../app/lib/text-index';
import type { NearHeadword } from '../app/lib/types';
import { findHeadword, readText } from './entries';

const FILE = 'meanings.bin';
/** What the model expects before a text that looks for others. */
const SEARCH = 'Represent this sentence for searching relevant passages: ';

/** How many of the nearest headwords Jev compares with the text. */
const CANDIDATES = 50;
/** Characters of each definition that Jev reads. */
const LONGEST = 300;
/** The lowest score of a word that fits, from 0 to 1. */
const FITS = 0.5;
/** How many headwords to list when none fits. */
const CLOSEST = 3;
/** The most milliseconds to wait for Jev. */
const LONGEST_WAIT = 2000;

export const Description = z.string().trim().min(1).max(300);

export const NearestLimit = z.coerce.number().int().min(1).max(50).default(10);

let meanings: MeaningIndex | undefined;

async function readMeanings(): Promise<MeaningIndex> {
  const file = await env.FILES.get(FILE);
  if (!file) throw new Error(`${FILE} is not in the bucket`);
  return (meanings = new MeaningIndex(await file.arrayBuffer()));
}

async function vectorOf(text: string): Promise<number[]> {
  const answer = await env.AI.run('@cf/baai/bge-base-en-v1.5', {
    text: SEARCH + text,
    pooling: 'cls',
  });
  const [vector] = ('data' in answer && answer.data) || [];
  if (!vector) throw new Error('The model gave no vector');
  return vector;
}

const stemsIn = (text: string) => Array.from(termsIn(text)).flatMap(({ stems }) => stems);

/** Chooses the headwords that fit a text, with the best first, or the closest few if none does. */
async function chooseFitting(
  text: string,
  headwords: ReadonlyArray<NearHeadword>
): Promise<NearHeadword[]> {
  const jev = new TypeSafeClient({
    apiKey: env.TYPESAFE_API_KEY,
    defaultModel: 'jev-1.16.0',
    timeout: LONGEST_WAIT,
    retry: { maxRetries: 0 },
  });
  const { answers } = await jev.systemOne({
    state: { search: text },
    questions: Object.fromEntries(
      headwords.map(({ id, word, definition }) => [
        id,
        noul(
          {
            question:
              'A reader typed `search` to find a word in a dictionary. Is this the kind of word they are looking for?',
            word,
            definition: definition.slice(0, LONGEST),
          },
          {
            true: 'The definition says what the search says, or the word belongs to the subject that the search names.',
            false: 'The definition only shares a word or a loose idea with the search.',
          }
        ),
      ])
    ),
  });
  const scored = headwords
    .map((headword) => ({ headword, score: answers[headword.id].noul }))
    .sort((a, b) => b.score - a.score);
  const fitting = scored.filter(({ score }) => score >= FITS);
  const fits = fitting.length > 0;
  return (fits ? fitting : scored.slice(0, CLOSEST)).map(({ headword }) => ({ ...headword, fits }));
}

/** Finds the headwords with the definitions nearest in meaning to a text, one for each entry. A headword that the text itself names is left out. */
export async function searchMeanings(text: string, limit: number): Promise<NearHeadword[]> {
  const [index, vector] = await Promise.all([meanings ?? readMeanings(), vectorOf(text)]);
  const said = new Set(stemsIn(text).filter((stem) => !summary.common.includes(stem)));
  const nearest = index.nearest(vector).flatMap(({ id, place }) => {
    const headword = findHeadword(id);
    const isNamed = headword && stemsIn(headword.word).some((stem) => said.has(stem));
    return headword && !isNamed ? { slug: id.split('/')[0], headword, place } : [];
  });
  const entries = Map.groupBy(nearest, ({ slug }) => slug);
  const headwords = await Promise.all(
    Array.from(entries.values())
      .slice(0, CANDIDATES)
      .map(async ([{ slug, headword, place }]) => {
        const text = headwordIn(await readText(chunks[chunkFor(slug, chunks)].file), headword.id);
        const { runs } = definitionsIn(text)[place] ?? { runs: [] };
        return { ...headword, definition: textOf(runs).trim() };
      })
  );
  const chosen = await chooseFitting(text, headwords).catch((error: unknown) => {
    console.error(error);
    return headwords;
  });
  return chosen.slice(0, limit);
}
