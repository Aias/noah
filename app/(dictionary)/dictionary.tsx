'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { filingKey, type ChunkSummary } from './format';
import { Pages } from './pages';
import { Bar, Edge, Rail } from './rail';
import { SearchDialog } from './search-dialog';
import { getWordAtPoint, linkWords, loadWords, lookupWord } from './words';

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
  const scroller = useRef<HTMLDivElement>(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!scroller.current) return;
    const { current } = scroller;
    const unlinkWords = linkWords(current);
    let pages: Pages | null = null;
    let left = false;
    void Promise.allSettled(Array.from(document.fonts, (font) => font.load())).then(() => {
      if (left) return;
      pages = new Pages(current, chunks, (word) => setPair(filingKey(word).slice(0, 2)));
      loadWords();
      current.focus();
    });
    return () => {
      left = true;
      unlinkWords();
      pages?.destroy();
    };
  }, [chunks]);

  useEffect(() => {
    function searchOnSlash(event: KeyboardEvent) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      setIsSearching(true);
    }
    addEventListener('keydown', searchOnSlash);
    return () => removeEventListener('keydown', searchOnSlash);
  }, []);

  return (
    <div className="fixed inset-0 grid grid-cols-[auto_1fr] overflow-hidden max-sm:grid-cols-[1fr_auto] max-sm:grid-rows-[1fr_auto]">
      <Rail pair={pair} pairs={pairs} onSearch={() => setIsSearching(true)} />
      <div
        ref={scroller}
        tabIndex={0}
        role="document"
        aria-label="Dictionary"
        className="dictionary relative min-h-0 min-w-0 snap-y snap-mandatory overflow-y-scroll outline-none [overflow-anchor:none]"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('button'))
            setIsSearching(true);
          else void openWord(event);
        }}
      />
      <Edge pair={pair} />
      <Bar onSearch={() => setIsSearching(true)} />
      {isSearching && <SearchDialog onClose={() => setIsSearching(false)} />}
    </div>
  );
}
