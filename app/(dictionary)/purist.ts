import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { followStorage, read, write } from './bookmarks';
import type { DictionaryChunk } from './format';

const STORED = 'purist';

/** Whether the reader wants only what the book printed, without the later additions. */
export const isPurist = () => read(STORED) === 'on';

export const setPurist = (isOn: boolean) => write(STORED, isOn ? 'on' : '');

export const usePurist = () => useSyncExternalStore(followStorage, isPurist, () => false);

/**
 * What `read` finds in the edition that the reader wants, once it is known. When the reader changes
 * this, the old one stays until the other loads.
 */
export function useEdition<Found>(read: (isPurist: boolean) => Promise<Found>): Found | undefined {
  const isPurist = usePurist();
  const [found, setFound] = useState<Found>();
  useEffect(() => {
    let left = false;
    void read(isPurist).then((found) => {
      if (!left) setFound(() => found);
    });
    return () => {
      left = true;
    };
  }, [read, isPurist]);
  return found;
}

/** The pieces of the text, given those of the whole one. */
export function useChunks(
  all: ReadonlyArray<DictionaryChunk>
): ReadonlyArray<DictionaryChunk> | undefined {
  return useEdition(
    useCallback(
      async (isPurist): Promise<ReadonlyArray<DictionaryChunk>> =>
        isPurist ? (await import('~/data/1913/chunks.json')).default : all,
      [all]
    )
  );
}

export async function readAuthors(isPurist: boolean) {
  const { default: authors } = await (isPurist
    ? import('~/data/1913/authors.json')
    : import('~/data/authors.json'));
  return authors;
}

export async function readLabels(isPurist: boolean) {
  const { default: labels } = await (isPurist
    ? import('~/data/1913/labels.json')
    : import('~/data/labels.json'));
  return labels;
}
