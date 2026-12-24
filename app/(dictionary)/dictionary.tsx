'use client';

import { useEffect, useRef, type MouseEvent } from 'react';
import { getWordAtPoint, HoverLinks, lookupWord } from '~/components/hover-links';
import type { ChunkSummary } from './format';
import { Pages } from './pages';
import { SearchDialog } from './search-dialog';
import { Tuner } from './tuner';

async function openWord({ target, clientX, clientY }: MouseEvent): Promise<void> {
  if (target instanceof Element && target.closest('a')) return;
  if (!getSelection()?.isCollapsed) return;
  const hit = getWordAtPoint(clientX, clientY);
  const slug = hit && (await lookupWord(hit.word));
  if (slug) location.assign(`#${encodeURIComponent(slug)}`);
}

export function Dictionary({ chunks }: { chunks: ReadonlyArray<ChunkSummary> }) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let pages: Pages | null = null;
    let left = false;
    void Promise.all(Array.from(document.fonts, (font) => font.load())).then(() => {
      if (left || !scroller.current) return;
      pages = new Pages(scroller.current, chunks);
      scroller.current.focus();
    });
    return () => {
      left = true;
      pages?.destroy();
    };
  }, [chunks]);

  return (
    <div className="dictionary fixed inset-0 z-10 overflow-hidden bg-background">
      <HoverLinks linkTo="#">
        <div
          ref={scroller}
          tabIndex={0}
          role="document"
          aria-label="Dictionary"
          className="h-dvh snap-y snap-mandatory overflow-y-scroll outline-none [overflow-anchor:none]"
          onClick={(event) => void openWord(event)}
        />
      </HoverLinks>
      <SearchDialog />
      <Tuner />
    </div>
  );
}
