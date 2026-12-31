'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { isPhone, isSearchShortcut, isTaken } from '~/lib/platform';
import { AbbreviationTooltip } from './abbreviation-tooltip';
import { AccountMenu } from './account-menu';
import { BookmarkList } from './bookmark-list';
import { HEADWORD, syncBookmarks, toggleBookmark } from './bookmarks';
import { CONTENTS } from './contents';
import { AUTHORS, filingKey, isInGallery, isSection, LABELS, type DictionaryChunk } from './format';
import { showFound } from './found-marks';
import { Pages } from './pages';
import { PictureSearch } from './picture-search';
import { PlatePopover } from './plate-popover';
import { useChunks } from './purist';
import { Bar, Edge, focusFloatingSearch, Rail } from './rail';
import { SearchDialog } from './search-dialog';
import type { SearchFieldHandle } from './search-field';
import { SubjectList } from './subject-list';
import { Icon } from './svg-icon';
import { SynonymsPopover } from './synonyms-popover';
import { TextSearch } from './text-search';
import { TITLE_PAGE } from './title-page';
import { WordKeys } from './word-keys';
import { WordSearch } from './word-search';
import { linkWords, loadWords, openWord } from './words';

const AuthorList = dynamic(() => import('./author-list').then(({ AuthorList }) => AuthorList));
const LabelList = dynamic(() => import('./label-list').then(({ LabelList }) => LabelList));

/** The button that a click presses, either itself or by the headword beside it. */
function buttonAt(target: EventTarget): HTMLButtonElement | null | undefined {
  if (!(target instanceof Element) || target.closest('a')) return null;
  const headword = getSelection()?.isCollapsed ? target.closest(HEADWORD) : null;
  return target.closest('button') ?? headword?.parentElement?.querySelector('button');
}

export function Dictionary({
  contents,
  chunks: all,
  pairs,
}: {
  contents: string;
  chunks: ReadonlyArray<DictionaryChunk>;
  pairs: ReadonlyArray<string>;
}) {
  const chunks = useChunks(all);
  const isKnown = Boolean(chunks);
  /** The id of the headword in view, or the slug of the section. */
  const [headword, setHeadword] = useState('');
  /** The address of the author or label whose meanings are in view. */
  const [selection, setSelection] = useState<string>();
  /** Whether the pages contain only the bookmarks. */
  const [isBookmarks, setIsBookmarks] = useState(false);
  /** Whether a phone shows the list of what is in the pages. */
  const [isListed, setIsListed] = useState(false);
  const [isThesaurus, setIsThesaurus] = useState(false);
  const pages = useRef<Pages>(null);
  const scroller = useRef<HTMLDivElement>(null);
  /** Whether the reader looks up a word, or searches the illustrations. */
  const [isSearching, setIsSearching] = useState(false);
  /** The text that the search of the full text starts with, while it is open. */
  const [textSearch, setTextSearch] = useState<string>();
  /** The field of that search, while it is open. */
  const textField = useRef<SearchFieldHandle>(null);
  /** What the reader looked for last in the full text. */
  const sought = useRef('');

  useEffect(() => {
    if (!scroller.current || !chunks) return;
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
        (id, isThesaurus, isBookmarks, selection) => {
          setHeadword(id);
          setIsThesaurus(isThesaurus);
          setIsBookmarks(isBookmarks);
          setSelection(selection);
        }
      );
      current.focus();
    });
    return () => {
      left = true;
      unlinkWords();
      pages.current?.destroy();
      pages.current = null;
    };
  }, [contents, isKnown]);

  useEffect(() => {
    if (!chunks) return;
    pages.current?.changeText(chunks);
    loadWords();
  }, [chunks]);

  /** Searches the full text for some words, or for what the reader looked for last. */
  function searchText(text?: string) {
    // While the dialog is open, the panel can't have the focus.
    flushSync(() => setIsSearching(false));
    const { current: field } = textField;
    if (field && text) field.find(text);
    if (text) sought.current = text;
    setTextSearch(sought.current);
    field?.focus();
  }

  function closeTextSearch() {
    showFound();
    setTextSearch(undefined);
    scroller.current?.focus();
  }

  const isGallery = isInGallery(headword);

  useEffect(() => {
    function searchOnShortcut(event: KeyboardEvent) {
      if (!isSearchShortcut(event)) return;
      const dialog = document.querySelector<HTMLDialogElement>('dialog[open]');
      const field = dialog?.querySelector<HTMLInputElement>('[role=combobox]');
      const isForText = event.key === 'f' && !isGallery;
      // A second press closes the search, and leaves the key to the browser's own.
      if (dialog && !isForText) {
        if (field) dialog.close();
      } else if (isForText && document.activeElement?.closest('search')) closeTextSearch();
      else if (!dialog || field) {
        event.preventDefault();
        if (isForText) searchText(field?.value);
        else if (!focusFloatingSearch()) setIsSearching(true);
      }
    }
    addEventListener('keydown', searchOnShortcut);
    return () => removeEventListener('keydown', searchOnShortcut);
  }, [isGallery]);

  useEffect(() => {
    function press(event: KeyboardEvent) {
      const { key, shiftKey, altKey, metaKey, ctrlKey, repeat } = event;
      if (altKey || metaKey || ctrlKey || repeat || isTaken(event)) return;
      // Some keyboards have the slash on a key with Shift.
      if (shiftKey && key !== '/') return;
      if (key.toLowerCase() === 'r') {
        setIsListed(false);
        pages.current?.openRandom();
        return;
      }
      const button = Array.from(document.querySelectorAll<HTMLElement>('button, a')).find(
        ({ ariaKeyShortcuts }) => ariaKeyShortcuts === key.toUpperCase()
      );
      if (!button) return;
      event.preventDefault();
      if (key !== '/' || !focusFloatingSearch()) button.click();
    }
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, []);

  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === 'visible') void syncBookmarks();
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  /** Shows the page on a phone, where the lists cover it. */
  const uncover = () => setIsListed(false);

  const readPlate = useCallback(
    async (plate: HTMLAnchorElement) => (await pages.current?.readPlate(plate)) ?? '',
    []
  );

  /** The first two letters of the word in view, or an empty text before the first word. */
  const pair = filingKey(headword.split('/')[0]).slice(0, 2);
  const controls = {
    isGallery,
    isBookmarks,
    isThesaurus,
    onOpen: uncover,
    onSearch: () => setIsSearching(true),
    onSwitchBookmarks() {
      setIsListed(!isBookmarks);
      setIsBookmarks(!isBookmarks);
      pages.current?.showBookmarks(!isBookmarks);
    },
    onSwitchThesaurus() {
      uncover();
      setIsThesaurus(!isThesaurus);
      pages.current?.showThesaurus(!isThesaurus);
    },
  };

  return (
    <div className="fixed inset-0 grid grid-cols-[auto_1fr] overflow-hidden max-sm:grid-cols-[1fr_auto] max-sm:grid-rows-[1fr_auto]">
      <Rail pair={pair} pairs={pairs} {...controls} />
      {isBookmarks && <BookmarkList current={headword} isOpen={isListed} onOpen={uncover} />}
      {isGallery && <SubjectList current={headword} isOpen={isListed} onOpen={uncover} />}
      {selection?.startsWith(AUTHORS) && (
        <AuthorList current={selection} isOpen={isListed} onOpen={uncover} />
      )}
      {selection?.startsWith(LABELS) && (
        <LabelList current={selection} isOpen={isListed} onOpen={uncover} />
      )}
      <div
        ref={scroller}
        tabIndex={0}
        role="document"
        aria-label="Dictionary"
        className="dictionary relative isolate col-start-2 row-start-1 min-h-0 min-w-0 snap-y snap-mandatory overflow-y-scroll outline-none [overflow-anchor:none] max-sm:col-start-1"
        onMouseDown={(event) => {
          // The second of two quick clicks would select the text of the headword.
          if (event.detail > 1 && buttonAt(event.target)) event.preventDefault();
        }}
        onClick={(event) => {
          const button = buttonAt(event.target);
          if (!button) void openWord(event);
          // Without a pointer, the reader is on the bookmark itself.
          else if (button.value && (!event.detail || button.matches(':has(~ [aria-current])')))
            toggleBookmark(button.value);
          else if (button.value) pages.current?.select(button);
          else if ((isBookmarks || isGallery || selection) && isPhone()) setIsListed(true);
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
      <Edge pair={pair} isBookmarks={isBookmarks} />
      <Bar {...controls} />
      {!isThesaurus && chunks && <SynonymsPopover chunks={chunks} />}
      <PlatePopover read={readPlate} />
      <AbbreviationTooltip />
      <AccountMenu />
      {chunks && <WordKeys id={headword} chunks={chunks} isThesaurus={isThesaurus} />}
      {textSearch !== undefined && chunks && (
        <TextSearch
          start={textSearch}
          sought={sought}
          field={textField}
          chunks={chunks}
          onOpen={(isThesaurus, match) => {
            uncover();
            pages.current?.openNextIn(isThesaurus, match);
          }}
          onClose={closeTextSearch}
        />
      )}
      {isSearching && (
        <SearchDialog
          label={isGallery ? 'Search the illustrations' : 'Look up a word'}
          className={
            isGallery
              ? 'mt-[14vh] w-[min(44rem,100vw-2rem)]'
              : 'mt-[20vh] w-[min(28rem,100vw-2rem)]'
          }
          onOpen={(isThesaurus) => {
            uncover();
            if (isThesaurus && !isGallery) pages.current?.openNextIn(true);
          }}
          onClose={() => setIsSearching(false)}
        >
          {(open) =>
            isGallery ? (
              <PictureSearch onOpen={open} />
            ) : (
              <WordSearch onOpen={open} onSearchText={searchText} />
            )
          }
        </SearchDialog>
      )}
    </div>
  );
}
