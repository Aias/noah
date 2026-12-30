import { WordList } from '~/lib/lookup';
import { readOnce } from '~/lib/read-once';
import { TextIndex, type FoundText } from '~/lib/text-index';
import type { FoundEntry, SearchResult } from '~/lib/types';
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

const words = once(
  async () => new WordList(await read(new URL('../data/words.txt', import.meta.url)))
);
const readFile = readOnce((file) => read(new URL(`/text/${file}`, location.origin)));
const index = once(async () => {
  const [list, { default: summary }] = await Promise.all([
    words(),
    import('~/data/text-index.json'),
  ]);
  return new TextIndex(summary, list, readFile);
});
const pictures = once(async () => {
  const { default: chunks } = await import('~/data/chunks.json');
  return readPictures(chunks, readFile);
});

void words();

const ANSWERS: { [Kind in keyof Answers]: (text: string) => Promise<Answers[Kind]> } = {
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

addEventListener('message', ({ data: { kind, text }, ports }: MessageEvent<Question>) => {
  void ANSWERS[kind](text).then((answer) => ports[0].postMessage(answer));
});
