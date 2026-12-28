import { Fragment, useEffect, useState, useSyncExternalStore } from 'react';
import { abbreviateSpeech } from '~/lib/part-of-speech';
import type { SearchResult } from '~/lib/types';
import { BOOKMARKS, followStorage, readBookmarks } from './bookmarks';
import { filingKey, headwordId, hrefOf } from './format';
import { SideList } from './side-list';
import { findEntries } from './words';

/** An entry with the headwords in it that are bookmarks. */
interface Row {
  slug: string;
  word: string;
  filing: string;
  headwords: Array<{ id: string; partOfSpeech: string }>;
}

/** The rows of some entries, in the order of the book. */
function rowsOf(entries: ReadonlyArray<SearchResult>, ids: ReadonlySet<string>): Row[] {
  return entries
    .map(({ key, slug, partsOfSpeech }) => ({
      slug,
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
    .sort((a, b) => a.filing.localeCompare(b.filing));
}

/** The reader's bookmarks beside the page. Each opens among the others, without the words between. */
export function BookmarkList({
  current,
  isOpen,
  onOpen,
}: {
  current: string;
  isOpen: boolean;
  onOpen: () => void;
}) {
  const stored = useSyncExternalStore(followStorage, readBookmarks, () => '');
  const [entries, setEntries] = useState<SearchResult[]>([]);
  const rows = rowsOf(entries, new Set(stored.split(' ')));
  const filing = filingKey(current.split('/')[0]);
  const near = rows.find((row) => row.filing >= filing) ?? rows.at(-1);

  useEffect(() => {
    const slugs = new Set(stored.split(' ').map((id) => id.split('/')[0]));
    void findEntries(slugs).then(setEntries);
  }, [stored]);

  const linkTo = (id: string, isCurrent = id === current) => ({
    href: hrefOf(BOOKMARKS + id),
    'aria-current': isCurrent || undefined,
    onClick: onOpen,
  });

  return (
    <SideList
      title="Bookmarks"
      nearest={near?.slug}
      isOpen={isOpen}
      rows={rows.map(({ slug, word, filing: [letter], headwords }, i) => ({
        key: slug,
        startsGroup: letter !== rows[i - 1]?.filing[0],
        content: (
          <>
            <a
              {...linkTo(
                headwords[0].id,
                headwords.some(({ id }) => id === current)
              )}
            >
              {word}
            </a>
            <i>
              {headwords.length === 1
                ? headwords[0].partOfSpeech
                : headwords.map(({ id, partOfSpeech }, place) => (
                    <Fragment key={id}>
                      {place > 0 && ', '}
                      <a {...linkTo(id)}>{partOfSpeech || '—'}</a>
                    </Fragment>
                  ))}
            </i>
          </>
        ),
      }))}
    />
  );
}
