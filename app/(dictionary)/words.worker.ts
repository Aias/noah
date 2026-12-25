import { closestNames, normalizeLookup, rankHeadwords } from '~/lib/lookup';
import type { SearchResult } from '~/lib/types';

/** Search ranks the entries that a reader may be typing. Lookup finds the one entry for a word in the text. */
export interface Question {
  kind: 'search' | 'lookup';
  text: string;
}

const LONGEST_LIST = 20;

const headwords: string[] = [];
const entries = new Map<string, SearchResult>();

async function load(): Promise<void> {
  const response = await fetch(new URL('../data/words.txt', import.meta.url));
  for (const line of (await response.text()).split('\n')) {
    const [key, slug, partOfSpeech, ...names] = line.split('\t');
    const headword = normalizeLookup(key);
    headwords.push(headword);
    for (const name of [headword, ...names]) entries.set(name, { key, slug, partOfSpeech });
  }
}

let loading: Promise<void> | undefined;

/** Loads the list once. If that fails, the next question tries again. */
function ready(): Promise<void> {
  return (loading ??= load().catch((error: unknown) => {
    loading = undefined;
    throw error;
  }));
}

void ready();

async function answer({ kind, text }: Question, port: MessagePort): Promise<void> {
  await ready();
  const names =
    kind === 'search'
      ? rankHeadwords(normalizeLookup(text), headwords, LONGEST_LIST)
      : closestNames(text)
          .filter((name) => entries.has(name))
          .slice(0, 1);
  port.postMessage(names.flatMap((name) => entries.get(name) ?? []));
}

addEventListener('message', ({ data, ports }: MessageEvent<Question>) => {
  void answer(data, ports[0]);
});
