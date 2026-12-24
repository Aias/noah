'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { SearchResult } from '~/lib/types';

/** Calls `onSlash` when the reader presses / outside a text field. */
export function useSlash(onSlash: () => void) {
  const slash = useEffectEvent(onSlash);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;

      if (!(e.target instanceof HTMLElement)) return;
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;

      e.preventDefault();
      slash();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
}

interface SearchBarProps {
  /** Opens an entry from a search bar in a dialog, where Enter opens the first result. */
  openEntry?: (slug: string) => void;
}

export function SearchBar({ openEntry }: SearchBarProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get('q') ?? '';
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const abortRef = useRef<AbortController>(null);
  const latest = useRef<Promise<Array<SearchResult>>>(Promise.resolve([]));
  const [results, setResults] = useState<Array<SearchResult>>();
  const [open, setOpen] = useState(false);
  const firstIndex = openEntry ? 0 : -1;
  const [activeIndex, setActiveIndex] = useState(firstIndex);

  // Sync input value when URL changes (adjust state during render, not effect)
  const [query, setQuery] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    setQuery(q);
  }

  useSlash(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  });

  function fetchResults(value: string) {
    abortRef.current?.abort();
    setActiveIndex(firstIndex);

    if (!value) {
      latest.current = Promise.resolve([]);
      setResults(undefined);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    latest.current = fetch(`/api/search?q=${encodeURIComponent(value)}`, {
      signal: controller.signal,
    }).then((r) => r.json());
    latest.current.then(setResults).catch(() => {});
  }

  function navigate(slug: string) {
    setOpen(false);
    inputRef.current?.blur();
    if (openEntry) openEntry(slug);
    else router.push(`/entry/${slug}`);
  }

  /** Waits for the results of what was typed last, so that a quick Enter opens the right entry. */
  async function openActive(e: React.SubmitEvent) {
    if (activeIndex < 0) return;
    e.preventDefault();
    const found = await latest.current.catch(() => []);
    if (found.length) navigate(found[activeIndex].slug);
  }

  function scrollToIndex(index: number) {
    const item = listRef.current?.children.item(index);
    if (item instanceof HTMLElement) {
      item.scrollIntoView({ block: 'nearest' });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open || !results?.length) return;

    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault();
        const next = activeIndex < results.length - 1 ? activeIndex + 1 : 0;
        setActiveIndex(next);
        scrollToIndex(next);
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        const prev = activeIndex > 0 ? activeIndex - 1 : results.length - 1;
        setActiveIndex(prev);
        scrollToIndex(prev);
        break;
      }
      case 'Escape':
        if (openEntry) break;
        e.preventDefault();
        setOpen(false);
        inputRef.current?.blur();
        break;
    }
  }

  const showDropdown = open && results;

  return (
    <search>
      <form action="/search" method="get" className="relative" onSubmit={(e) => void openActive(e)}>
        <input
          ref={inputRef}
          // Chrome clears a search field on Escape and leaves its dialog open.
          type={openEntry ? 'text' : 'search'}
          name="q"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            fetchResults(e.target.value);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            // Delay so clicks on results register
            setTimeout(() => setOpen(false), 150);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Look up a word…"
          aria-label="Search dictionary"
          aria-keyshortcuts="/"
          aria-expanded={!!showDropdown}
          aria-controls="search-results"
          aria-activedescendant={
            showDropdown && results.length && activeIndex >= 0
              ? `search-result-${activeIndex}`
              : undefined
          }
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          className="w-full rounded-lg border border-input bg-background px-4 py-2 font-sans text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
        />
        {!open && !query && (
          <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded border border-border px-1.5 py-0.5 text-xs text-muted-foreground">
            /
          </kbd>
        )}
        {showDropdown && (
          <ul
            ref={listRef}
            id="search-results"
            role="listbox"
            className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto overscroll-contain rounded-lg border border-border bg-background py-1 shadow-lg"
          >
            {!results.length && (
              <li className="px-4 py-1.5 text-muted-foreground">No entries found</li>
            )}
            {results.map((result, i) => (
              <li
                key={result.key}
                id={`search-result-${i}`}
                role="option"
                aria-selected={i === activeIndex}
              >
                <Link
                  href={openEntry ? `#${encodeURIComponent(result.slug)}` : `/entry/${result.slug}`}
                  tabIndex={-1}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    navigate(result.slug);
                  }}
                  className={`flex items-baseline gap-2 px-4 py-1.5 ${i === activeIndex ? 'bg-muted text-foreground' : 'text-foreground/80 hover:bg-muted/50'}`}
                >
                  {result.key}
                  {result.partOfSpeech && (
                    <span className="text-sm text-muted-foreground italic">
                      {result.partOfSpeech}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </form>
    </search>
  );
}
