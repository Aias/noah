import './synonyms.css';
import { useEffect, useRef } from 'react';
import { followPointer } from '~/lib/hover-popover';
import type { Synonyms } from '~/lib/types';
import { HEADWORD } from './bookmarks';
import { chunkFor, type DictionaryChunk } from './format';
import { synonymsHtml } from './synonyms';

const files = new Map<string, Promise<Record<string, Synonyms>>>();

function readFile(file: string): Promise<Record<string, Synonyms>> {
  const known = files.get(file);
  if (known) return known;
  const reading = fetch(`/text/${file}`).then((response) => {
    if (!response.ok) throw new Error(`Synonyms ${file} did not load`);
    return response.json();
  });
  reading.catch(() => files.delete(file));
  files.set(file, reading);
  return reading;
}

/** The first line of the headword under the pointer. A finger's tap has another use there. */
function lineAt(target: EventTarget | null, isTouched: boolean): HTMLElement | null {
  if (isTouched || !(target instanceof Element)) return null;
  return target.closest(`${HEADWORD}, .bookmark`)?.parentElement ?? null;
}

/** Shows the synonyms of a headword beside it. */
export function SynonymsPopover({ chunks }: { chunks: ReadonlyArray<DictionaryChunk> }) {
  const popover = useRef<HTMLDivElement>(null);
  useEffect(() => {
    async function read(line: HTMLElement): Promise<string | undefined> {
      const key = line.querySelector<HTMLButtonElement>('.bookmark')?.value;
      if (!key) return undefined;
      const chunk = chunks[chunkFor(key.split('/')[0], chunks)];
      const synonyms = (await readFile(chunk.synonyms))[key];
      return synonyms && synonymsHtml(synonyms);
    }
    return popover.current ? followPointer(popover.current, { sourceAt: lineAt, read }) : undefined;
  }, [chunks]);
  return (
    <div
      ref={popover}
      popover="auto"
      aria-label="Synonyms"
      className="hover-popover synonyms-popover thesaurus panel"
    />
  );
}
