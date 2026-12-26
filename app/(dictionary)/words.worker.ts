import { WordList } from '~/lib/lookup';

export interface Question {
  kind: 'search' | 'lookup';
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

async function answer({ kind, text }: Question, port: MessagePort): Promise<void> {
  const words = await ready();
  port.postMessage(kind === 'search' ? words.search(text) : [words.lookUp(text)].filter(Boolean));
}

addEventListener('message', ({ data, ports }: MessageEvent<Question>) => {
  void answer(data, ports[0]);
});
