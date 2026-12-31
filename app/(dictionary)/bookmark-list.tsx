import { Fragment, useEffect, useState, useSyncExternalStore } from 'react';
import { abbreviateSpeech } from '~/lib/part-of-speech';
import type { SearchResult } from '~/lib/types';
import { BOOKMARKS, followStorage, readBookmarks } from './bookmarks';
import { filingKey, headwordId } from './format';
import { usePurist } from './purist';
import { ListLink, SideList, type ListProps } from './side-list';
import { findEntries } from './words';

/** An entry with the headwords in it that are bookmarks. */
interface Row {
  /** The address of the first of them. */
  address: string;
  word: string;
  filing: string;
  headwords: Array<{ id: string; partOfSpeech: string }>;
}

/** The rows of some entries, in the order of the book. */
function rowsOf(entries: ReadonlyArray<SearchResult>, ids: ReadonlySet<string>): Row[] {
  return entries
    .map(({ key, slug, partsOfSpeech }) => ({
      word: key,
      filing: filingKey(slug),
      headwords: partsOfSpeech
        .map((name, place) => ({
          id: headwordId(slug, place),
          partOfSpeech: abbreviateSpeech(name),
        }))
        .filter(({ id }) => ids.has(id)),
    }))
    .filter(({ headwords }) => headwords.length)
    .map((row) => ({ ...row, address: BOOKMARKS + row.headwords[0].id }))
    .sort((a, b) => a.filing.localeCompare(b.filing));
}

/** The reader's bookmarks beside the page. Each opens among the others, without the words between. */
export function BookmarkList({ current, isOpen, onOpen }: ListProps) {
  const stored = useSyncExternalStore(followStorage, readBookmarks, () => '');
  const isPurist = usePurist();
  const [entries, setEntries] = useState<SearchResult[]>([]);
  const rows = rowsOf(entries, new Set(stored.split(' ')));
  const filing = filingKey(current.split('/')[0]);
  const near = rows.find((row) => row.filing >= filing) ?? rows.at(-1);

  useEffect(() => {
    const slugs = new Set(stored.split(' ').map((id) => id.split('/')[0]));
    void findEntries(slugs).then(setEntries);
  }, [stored, isPurist]);

  return (
    <SideList
      title="Bookmarks"
      current={rows.find((row) => row.headwords.some(({ id }) => id === current))?.address}
      nearest={near?.address}
      isOpen={isOpen}
      onOpen={onOpen}
      rows={rows.map(({ address, word, filing: [letter], headwords }, i) => ({
        address,
        name: word,
        end:
          headwords.length === 1
            ? headwords[0].partOfSpeech
            : headwords.map(({ id, partOfSpeech }, place) => (
                <Fragment key={id}>
                  {place > 0 && ', '}
                  <ListLink address={BOOKMARKS + id} isCurrent={id === current} onOpen={onOpen}>
                    {partOfSpeech || '—'}
                  </ListLink>
                </Fragment>
              )),
        startsGroup: letter !== rows[i - 1]?.filing[0],
      }))}
    />
  );
}
