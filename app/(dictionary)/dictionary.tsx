'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { HEADWORD, toggleFavorite } from './favorites';
import { filingKey, type ChunkSummary } from './format';
import { Pages } from './pages';
import { Bar, Edge, Rail } from './rail';
import { SearchDialog } from './search-dialog';
import { getWordAtPoint, linkWords, loadWords, lookupWord } from './words';

/** The button that a click presses, either itself or by the headword beside it. */
function buttonAt(target: EventTarget): HTMLButtonElement | null | undefined {
  if (!(target instanceof Element)) return null;
  const headword = getSelection()?.isCollapsed ? target.closest(HEADWORD) : null;
  return target.closest('button') ?? headword?.parentElement?.querySelector('button');
}

async function openWord({ target, clientX, clientY }: MouseEvent): Promise<void> {
  if (target instanceof Element && target.closest('a')) return;
  if (!getSelection()?.isCollapsed) return;
  const hit = getWordAtPoint(clientX, clientY);
  const slug = hit && (await lookupWord(hit.word));
  if (slug) location.assign(`#${encodeURIComponent(slug)}`);
}

export function Dictionary({
  chunks,
  pairs,
}: {
  chunks: ReadonlyArray<ChunkSummary>;
  pairs: ReadonlyArray<string>;
}) {
  /** The first two letters of the word in view. */
  const [pair, setPair] = useState('');
  const [isFavorites, setIsFavorites] = useState(false);
  const pages = useRef<Pages>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!scroller.current) return;
    const { current } = scroller;
    const unlinkWords = linkWords(current);
    let left = false;
    void Promise.allSettled(Array.from(document.fonts, (font) => font.load())).then(() => {
      if (left) return;
      pages.current = new Pages(current, chunks, (word, isFavorites) => {
        setPair(filingKey(word).slice(0, 2));
        setIsFavorites(isFavorites);
      });
      loadWords();
      current.focus();
    });
    return () => {
      left = true;
      unlinkWords();
      pages.current?.destroy();
      pages.current = null;
    };
  }, [chunks]);

  useEffect(() => {
    const isMac = /^(?:Mac|iP)/.test(navigator.platform);
    function searchOnShortcut(event: KeyboardEvent) {
      const { key, altKey, metaKey, ctrlKey, target } = event;
      const isCommand = isMac ? metaKey && !ctrlKey : ctrlKey;
      if (altKey || !(isCommand ? ['f', 'k', '/'] : ['/']).includes(key)) return;
      if (target instanceof HTMLInputElement) {
        // A second press closes the search, and leaves the key to the browser's own.
        if (isCommand) target.closest('dialog')?.close();
        return;
      }
      event.preventDefault();
      setIsSearching(true);
    }
    addEventListener('keydown', searchOnShortcut);
    return () => removeEventListener('keydown', searchOnShortcut);
  }, []);

  function switchFavorites() {
    setIsFavorites(!isFavorites);
    pages.current?.showFavorites(!isFavorites);
  }

  return (
    <div className="fixed inset-0 grid grid-cols-[auto_1fr] overflow-hidden max-sm:grid-cols-[1fr_auto] max-sm:grid-rows-[1fr_auto]">
      <Rail
        pair={pair}
        pairs={pairs}
        isFavorites={isFavorites}
        onSearch={() => setIsSearching(true)}
        onSwitchFavorites={switchFavorites}
      />
      <div
        ref={scroller}
        tabIndex={0}
        role="document"
        aria-label="Dictionary"
        className="dictionary relative min-h-0 min-w-0 snap-y snap-mandatory overflow-y-scroll outline-none [overflow-anchor:none]"
        onClick={(event) => {
          const button = buttonAt(event.target);
          if (!button) void openWord(event);
          else if (button.value) toggleFavorite(button.value);
          else setIsSearching(true);
        }}
      />
      <Edge pair={pair} />
      <Bar
        isFavorites={isFavorites}
        onSearch={() => setIsSearching(true)}
        onSwitchFavorites={switchFavorites}
      />
      {isSearching && (
        <SearchDialog
          onOpen={() => pages.current?.search()}
          onClose={() => setIsSearching(false)}
        />
      )}
    </div>
  );
}
