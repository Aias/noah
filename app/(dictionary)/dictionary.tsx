'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { ChunkSummary } from './format';
import { Pages } from './pages';
import { SearchDialog } from './search-dialog';
import { getWordAtPoint, linkWords, lookupWord } from './words';

async function openWord({ target, clientX, clientY }: MouseEvent): Promise<void> {
  if (target instanceof Element && target.closest('a')) return;
  if (!getSelection()?.isCollapsed) return;
  const hit = getWordAtPoint(clientX, clientY);
  const slug = hit && (await lookupWord(hit.word));
  if (slug) location.assign(`#${encodeURIComponent(slug)}`);
}

export function Dictionary({ chunks }: { chunks: ReadonlyArray<ChunkSummary> }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!scroller.current) return;
    const { current } = scroller;
    const unlinkWords = linkWords(current);
    let pages: Pages | null = null;
    let left = false;
    void Promise.all(Array.from(document.fonts, (font) => font.load())).then(() => {
      if (left) return;
      pages = new Pages(current, chunks);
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
    <div className="dictionary fixed inset-0 overflow-hidden">
      <div
        ref={scroller}
        tabIndex={0}
        role="document"
        aria-label="Dictionary"
        className="h-dvh snap-y snap-mandatory overflow-y-scroll outline-none [overflow-anchor:none]"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('button'))
            setIsSearching(true);
          else void openWord(event);
        }}
      />
      {isSearching && <SearchDialog onClose={() => setIsSearching(false)} />}
    </div>
  );
}
