import { WordList } from '~/lib/lookup';

export interface Question {
  kind: 'search' | 'lookup' | 'slugs';
  text: string;
}

async function load(): Promise<WordList> {
  const response = await fetch(new URL('../data/words.txt', import.meta.url));
  return new WordList(await response.text());
}

let loading: Promise<WordList> | undefined;

/** Loads the list once. If that fails, the next question tries again. */
function ready(): Promise<WordList> {
  return (loading ??= load().catch((error: unknown) => {
    loading = undefined;
    throw error;
  }));
}

void ready();

const ANSWERS: Record<Question['kind'], (words: WordList, text: string) => unknown[]> = {
  search: (words, text) => words.search(text),
  lookup: (words, text) => [words.lookUp(text)].filter(Boolean),
  slugs: (words, text) => text.split(' ').flatMap((slug) => words.bySlug.get(slug) ?? []),
};

async function answer({ kind, text }: Question, port: MessagePort): Promise<void> {
  port.postMessage(ANSWERS[kind](await ready(), text));
}

addEventListener('message', ({ data, ports }: MessageEvent<Question>) => {
  void answer(data, ports[0]);
});
