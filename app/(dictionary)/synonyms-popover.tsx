import './synonyms.css';
import { useCallback } from 'react';
import { HoverPopover } from '~/lib/hover-popover';
import { readOnce } from '~/lib/read-once';
import type { Synonyms } from '~/lib/types';
import { HEADWORD } from './bookmarks';
import { chunkFor, type DictionaryChunk } from './format';
import { synonymsHtml } from './synonyms';

const readFile = readOnce(async (file): Promise<Record<string, Synonyms>> => {
  const response = await fetch(`/text/${file}`);
  if (!response.ok) throw new Error(`Synonyms ${file} did not load`);
  return response.json();
});

/** The first line of the headword under the pointer. A finger's tap has another use there. */
function lineAt(target: EventTarget | null, isTouched: boolean): HTMLElement | null {
  if (isTouched || !(target instanceof Element)) return null;
  return target.closest(`${HEADWORD}, .bookmark`)?.parentElement ?? null;
}

/** Shows the synonyms of a headword beside it. */
export function SynonymsPopover({ chunks }: { chunks: ReadonlyArray<DictionaryChunk> }) {
  const read = useCallback(
    async (line: HTMLElement) => {
      const key = line.querySelector<HTMLButtonElement>('.bookmark')?.value;
      if (!key) return undefined;
      const chunk = chunks[chunkFor(key.split('/')[0], chunks)];
      const synonyms = (await readFile(chunk.synonyms))[key];
      return synonyms && synonymsHtml(synonyms);
    },
    [chunks]
  );
  return (
    <HoverPopover
      sourceAt={lineAt}
      read={read}
      aria-label="Synonyms"
      className="hover-popover synonyms-popover thesaurus panel"
    />
  );
}
