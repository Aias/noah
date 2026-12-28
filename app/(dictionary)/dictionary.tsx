'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isMac } from '~/lib/platform';
import { AccountMenu } from './account-menu';
import { BookmarkList } from './bookmark-list';
import { HEADWORD, syncBookmarks, toggleBookmark } from './bookmarks';
import { CONTENTS } from './contents';
import { filingKey, isInGallery, isSection, type DictionaryChunk } from './format';
import { Pages } from './pages';
import { PictureSearch } from './picture-search';
import { PlatePopover } from './plate-popover';
import { Bar, Edge, Rail } from './rail';
import { SearchDialog } from './search-dialog';
import { SubjectList } from './subject-list';
import { Icon } from './svg-icon';
import { SynonymsPopover } from './synonyms-popover';
import { TITLE_PAGE } from './title-page';
import { WordSearch } from './word-search';
import { linkWords, loadWords, openWord } from './words';

const AuthorList = dynamic(() => import('./author-list').then(({ AuthorList }) => AuthorList));

/** The button that a click presses, either itself or by the headword beside it. */
function buttonAt(target: EventTarget): HTMLButtonElement | null | undefined {
  if (!(target instanceof Element) || target.closest('a')) return null;
  const headword = getSelection()?.isCollapsed ? target.closest(HEADWORD) : null;
  return target.closest('button') ?? headword?.parentElement?.querySelector('button');
}

export function Dictionary({
  contents,
  chunks,
  pairs,
}: {
  contents: string;
  chunks: ReadonlyArray<DictionaryChunk>;
  pairs: ReadonlyArray<string>;
}) {
  /** The id of the headword in view, or the slug of the section. */
  const [headword, setHeadword] = useState('');
  /** The author whose quotations are in view. */
  const [author, setAuthor] = useState<string>();
  /** Whether the list of bookmarks is shown. */
  const [isBookmarkList, setIsBookmarkList] = useState(false);
  /** Whether the pages contain only the bookmarks. */
  const [isAmongBookmarks, setIsAmongBookmarks] = useState(false);
  /** Whether a phone shows the subjects of the gallery, or the authors. */
  const [isListed, setIsListed] = useState(false);
  const [isThesaurus, setIsThesaurus] = useState(false);
  const pages = useRef<Pages>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!scroller.current) return;
    const { current } = scroller;
    const unlinkWords = linkWords(current);
    let left = false;
    const { fontFamily } = getComputedStyle(current);
    const fonts = Array.from(document.fonts).filter(({ family }) =>
      fontFamily.includes(family.replaceAll('"', ''))
    );
    void Promise.allSettled(fonts.map((font) => font.load())).then(() => {
      if (left) return;
      pages.current = new Pages(
        current,
        contents,
        chunks,
        (id, isThesaurus, isAmongBookmarks, author) => {
          setHeadword(id);
          setIsThesaurus(isThesaurus);
          setIsAmongBookmarks(isAmongBookmarks);
          setAuthor(author);
        }
      );
      loadWords();
      current.focus();
    });
    return () => {
      left = true;
      unlinkWords();
      pages.current?.destroy();
      pages.current = null;
    };
  }, [contents, chunks]);

  useEffect(() => {
    function searchOnShortcut(event: KeyboardEvent) {
      const { key, altKey, metaKey, ctrlKey } = event;
      const isCommand = isMac() ? metaKey && !ctrlKey : ctrlKey;
      if (altKey || !isCommand || !['f', 'k', '/'].includes(key)) return;
      if (document.querySelector('dialog[open]')) {
        // A second press closes the search, and leaves the key to the browser's own.
        document.querySelector('dialog[open] [role=combobox]')?.closest('dialog')?.close();
        return;
      }
      event.preventDefault();
      setIsSearching(true);
    }
    addEventListener('keydown', searchOnShortcut);
    return () => removeEventListener('keydown', searchOnShortcut);
  }, []);

  useEffect(() => {
    function pressButton(event: KeyboardEvent) {
      const { key, altKey, metaKey, ctrlKey, repeat } = event;
      if (altKey || metaKey || ctrlKey || repeat || document.querySelector('dialog[open]')) return;
      const button = Array.from(document.querySelectorAll<HTMLElement>('button, a')).find(
        ({ ariaKeyShortcuts }) => ariaKeyShortcuts === key.toUpperCase()
      );
      if (!button) return;
      event.preventDefault();
      button.click();
    }
    addEventListener('keydown', pressButton);
    return () => removeEventListener('keydown', pressButton);
  }, []);

  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === 'visible') void syncBookmarks();
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  const isPhone = () => matchMedia('(width < 40rem)').matches;

  /** Shows the page on a phone, where the lists cover it. */
  function uncover() {
    setIsListed(false);
    if (isPhone()) setIsBookmarkList(false);
  }

  const readPlate = useCallback(
    async (plate: HTMLAnchorElement) => (await pages.current?.readPlate(plate)) ?? '',
    []
  );

  /** The first two letters of the word in view, or an empty text before the first word. */
  const pair = filingKey(headword.split('/')[0]).slice(0, 2);
  const isGallery = isInGallery(headword);
  const isBookmarks = isBookmarkList || isAmongBookmarks;
  const controls = {
    isGallery,
    isBookmarks,
    isThesaurus,
    onOpen: uncover,
    onSearch: () => setIsSearching(true),
    onSwitchBookmarks() {
      setIsBookmarkList(!isBookmarks);
      if (isAmongBookmarks) pages.current?.leaveBookmarks();
    },
    onSwitchThesaurus() {
      uncover();
      setIsThesaurus(!isThesaurus);
      pages.current?.showThesaurus(!isThesaurus);
    },
  };

  return (
    <div className="fixed inset-0 grid grid-cols-[auto_auto_1fr] overflow-hidden max-sm:grid-cols-[1fr_auto] max-sm:grid-rows-[1fr_auto]">
      <Rail pair={pair} pairs={pairs} {...controls} />
      {isBookmarkList && <BookmarkList current={headword} onOpen={uncover} />}
      {isGallery && <SubjectList current={headword} isOpen={isListed} onOpen={uncover} />}
      {author && <AuthorList current={author} isOpen={isListed} onOpen={uncover} />}
      <div
        ref={scroller}
        tabIndex={0}
        role="document"
        aria-label="Dictionary"
        className="dictionary relative isolate col-start-3 row-start-1 min-h-0 min-w-0 snap-y snap-mandatory overflow-y-scroll outline-none [overflow-anchor:none] max-sm:col-start-1"
        onClick={(event) => {
          const button = buttonAt(event.target);
          if (!button) void openWord(event);
          else if (button.value) toggleBookmark(button.value);
          else if (isAmongBookmarks && isPhone()) setIsBookmarkList(true);
          else if ((isGallery || author) && isPhone()) setIsListed(true);
          else setIsSearching(true);
        }}
      >
        {isSection(headword) && headword !== CONTENTS && !isGallery && (
          <a
            href="#a"
            className="to-entries"
            // Leaves the focus on the page, so that keys still scroll it.
            onMouseDown={(event) => event.preventDefault()}
          >
            Skip to A
            <Icon>
              <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" />
            </Icon>
          </a>
        )}
        <noscript>
          <section dangerouslySetInnerHTML={{ __html: TITLE_PAGE }} />
        </noscript>
      </div>
      <Edge pair={pair} />
      <Bar {...controls} />
      {!isThesaurus && <SynonymsPopover chunks={chunks} />}
      <PlatePopover read={readPlate} />
      <AccountMenu />
      {isSearching && (
        <SearchDialog
          label={isGallery ? 'Search the pictures' : 'Look up a word'}
          className={
            isGallery
              ? 'mt-[14vh] w-[min(44rem,100vw-2rem)]'
              : 'mt-[20vh] w-[min(28rem,100vw-2rem)]'
          }
          onOpen={(isThesaurus) => {
            uncover();
            if (isThesaurus && !isGallery) pages.current?.searchThesaurus();
          }}
          onClose={() => setIsSearching(false)}
        >
          {(open) =>
            isGallery ? (
              <PictureSearch chunks={chunks} onOpen={open} />
            ) : (
              <WordSearch onOpen={open} />
            )
          }
        </SearchDialog>
      )}
    </div>
  );
}
