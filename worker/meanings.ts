import { env } from 'cloudflare:workers';
import * as z from 'zod';
import { definitionsIn, textOf } from '../app/(dictionary)/entry-parts';
import { chunkFor } from '../app/(dictionary)/format';
import { headwordIn } from '../app/(dictionary)/read-headword';
import chunks from '../app/data/chunks.json';
import summary from '../app/data/text-index.json';
import { MeaningIndex } from '../app/lib/meaning-index';
import { termsIn } from '../app/lib/text-index';
import { findHeadword, readText } from './entries';

const FILE = 'meanings.bin';
/** What the model expects before a text that looks for others. */
const SEARCH = 'Represent this sentence for searching relevant passages: ';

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

/** Finds the headwords with the definitions nearest in meaning to a text, one for each entry. A headword that the text itself names is left out. */
export async function searchMeanings(text: string, limit: number) {
  const [index, vector] = await Promise.all([meanings ?? readMeanings(), vectorOf(text)]);
  const said = new Set(stemsIn(text).filter((stem) => !summary.common.includes(stem)));
  const nearest = index.nearest(vector).flatMap(({ id, place }) => {
    const headword = findHeadword(id);
    const isNamed = headword && stemsIn(headword.word).some((stem) => said.has(stem));
    return headword && !isNamed ? { slug: id.split('/')[0], headword, place } : [];
  });
  const entries = Map.groupBy(nearest, ({ slug }) => slug);
  return Promise.all(
    Array.from(entries.values())
      .slice(0, limit)
      .map(async ([{ slug, headword, place }]) => {
        const text = headwordIn(await readText(chunks[chunkFor(slug, chunks)].file), headword.id);
        const { runs } = definitionsIn(text)[place] ?? { runs: [] };
        return { ...headword, definition: textOf(runs).trim() };
      })
  );
}
