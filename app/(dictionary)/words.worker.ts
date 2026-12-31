import { WordList } from '~/lib/lookup';
import { readOnce } from '~/lib/read-once';
import { TextIndex, type FoundText, type IndexSummary } from '~/lib/text-index';
import type { FoundEntry, SearchResult } from '~/lib/types';
import type { DictionaryChunk } from './format';
import { findPictures, readPictures, type FoundPicture } from './pictures';

/** The most pictures that a search finds. */
const MOST_PICTURES = 200;

/** What each kind of question about a text finds. */
export interface Answers {
  search: FoundEntry[];
  lookup: SearchResult | undefined;
  slugs: SearchResult[];
  pictures: FoundPicture[];
  fullText: FoundText;
}

export interface Question {
  kind: keyof Answers;
  text: string;
  isPurist: boolean;
}

async function read(address: string | URL): Promise<string> {
  const response = await fetch(address);
  if (!response.ok) throw new Error(`${address} did not load`);
  return response.text();
}

/** Loads something once. If that fails, the next question tries again. */
function once<Result>(load: () => Promise<Result>): () => Promise<Result> {
  const loaded = readOnce(load);
  return () => loaded('');
}

const readFile = readOnce((file) => read(new URL(`/text/${file}`, location.origin)));

interface Lists {
  words: URL;
  readIndex: () => Promise<{ default: IndexSummary }>;
  readChunks: () => Promise<{ default: DictionaryChunk[] }>;
}

/** Answers questions about one edition, whose lists load with the first that needs them. */
function answersFrom({ words: address, readIndex, readChunks }: Lists): {
  [Kind in keyof Answers]: (text: string) => Promise<Answers[Kind]>;
} {
  const words = once(async () => new WordList(await read(address)));
  const index = once(async () => {
    const [list, { default: summary }] = await Promise.all([words(), readIndex()]);
    return new TextIndex(summary, list, readFile);
  });
  const pictures = once(async () => readPictures((await readChunks()).default, readFile));
  return {
    search: async (text) => (await words()).search(text),
    lookup: async (text) => (await words()).lookUp(text),
    slugs: async (text) => {
      const { bySlug } = await words();
      return text.split(' ').flatMap((slug) => bySlug.get(slug) ?? []);
    },
    pictures: async (text) =>
      findPictures(await pictures(), (await words()).formsOf(text)).slice(0, MOST_PICTURES),
    fullText: async (text) => (await index()).search(text),
  };
}

const all = answersFrom({
  words: new URL('../data/words.txt', import.meta.url),
  readIndex: () => import('~/data/text-index.json'),
  readChunks: () => import('~/data/chunks.json'),
});
const printed = answersFrom({
  words: new URL('../data/1913/words.txt', import.meta.url),
  readIndex: () => import('~/data/1913/text-index.json'),
  readChunks: () => import('~/data/1913/chunks.json'),
});

addEventListener('message', ({ data, ports }: MessageEvent<Question>) => {
  const { kind, text, isPurist } = data;
  void (isPurist ? printed : all)[kind](text).then((answer) => ports[0].postMessage(answer));
});
