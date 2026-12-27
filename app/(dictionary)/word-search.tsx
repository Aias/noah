import { useRef, useState, type ChangeEvent, type KeyboardEvent, type SubmitEvent } from 'react';
import type { SearchResult } from '~/lib/types';
import { searchWords } from './words';

/** A search field, with the entries that it finds below it. */
export function WordSearch({ onOpen }: { onOpen: (slug: string, isThesaurus: boolean) => void }) {
  const list = useRef<HTMLUListElement>(null);
  /** The results for what was typed last, so that a quick Enter opens the right entry. */
  const latest = useRef<Promise<SearchResult[]>>(Promise.resolve([]));
  const [results, setResults] = useState<SearchResult[]>();
  const [active, setActive] = useState(0);

  function search({ target: { value } }: ChangeEvent<HTMLInputElement>) {
    const isEmpty = !value.trim();
    latest.current = isEmpty ? Promise.resolve([]) : searchWords(value);
    void latest.current.then((found) => {
      setActive(0);
      setResults(isEmpty ? undefined : found);
    });
  }

  async function submit(event: SubmitEvent | KeyboardEvent, isThesaurus = false) {
    event.preventDefault();
    const found = await latest.current;
    if (found.length) onOpen(found[active].slug, isThesaurus);
  }

  function press(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void submit(event, true);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !results?.length) return;
    event.preventDefault();
    const next = (active + step + results.length) % results.length;
    setActive(next);
    list.current?.children[next].scrollIntoView({ block: 'nearest' });
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <input
        onChange={search}
        onKeyDown={press}
        placeholder="Look up a word…"
        aria-label="Search dictionary"
        aria-expanded={!!results}
        aria-controls="search-results"
        aria-activedescendant={results?.length ? `search-result-${active}` : undefined}
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        className="w-full px-4 py-2 font-sans outline-none"
      />
      {results && (
        <ul
          ref={list}
          id="search-results"
          role="listbox"
          className="max-h-64 overflow-y-auto overscroll-contain border-t border-border py-1"
        >
          {!results.length && (
            <li className="px-4 py-1.5 font-sans text-muted-foreground">No entries found</li>
          )}
          {results.map(({ key, slug, partsOfSpeech: [partOfSpeech] }, i) => (
            <li
              key={key}
              id={`search-result-${i}`}
              role="option"
              aria-selected={i === active}
              className="flex cursor-pointer items-baseline gap-2 px-4 py-1.5 text-foreground/80 hover:bg-muted/50 aria-selected:bg-muted aria-selected:text-foreground"
              onClick={() => onOpen(slug, false)}
            >
              {key}
              {partOfSpeech && (
                <span className="text-sm text-muted-foreground italic">{partOfSpeech}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
