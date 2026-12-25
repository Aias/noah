import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type SubmitEvent,
} from 'react';
import type { SearchResult } from '~/lib/types';

/** A search field over the page. */
export function SearchDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const request = useRef<AbortController>(null);
  /** The results for what was typed last, so that a quick Enter opens the right entry. */
  const latest = useRef<Promise<SearchResult[]>>(Promise.resolve([]));
  const [results, setResults] = useState<SearchResult[]>();
  const [active, setActive] = useState(0);

  useEffect(() => dialog.current?.showModal(), []);

  function open(slug: string) {
    dialog.current?.close();
    location.assign(`#${encodeURIComponent(slug)}`);
  }

  function search({ target: { value } }: ChangeEvent<HTMLInputElement>) {
    request.current?.abort();
    request.current = new AbortController();
    const { signal } = request.current;
    latest.current = fetch(`/api/search?q=${encodeURIComponent(value)}`, { signal }).then(
      (response) => response.json()
    );
    latest.current.then(
      (found) => {
        setActive(0);
        setResults(value.trim() ? found : undefined);
      },
      () => {}
    );
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const found = await latest.current.catch(() => []);
    if (found.length) open(found[active].slug);
  }

  function move(event: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !results?.length) return;
    event.preventDefault();
    const next = (active + step + results.length) % results.length;
    setActive(next);
    list.current?.children[next].scrollIntoView({ block: 'nearest' });
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Look up a word"
      onClose={onClose}
      onClick={({ target, currentTarget }) => {
        if (target === currentTarget) currentTarget.close();
      }}
      className="mx-auto mt-[20vh] w-[min(28rem,100vw-2rem)] overflow-visible bg-transparent text-base text-foreground backdrop:bg-background/60"
    >
      <form className="relative" onSubmit={(event) => void submit(event)}>
        <input
          onChange={search}
          onKeyDown={move}
          placeholder="Look up a word…"
          aria-label="Search dictionary"
          aria-expanded={!!results}
          aria-controls="search-results"
          aria-activedescendant={results?.length ? `search-result-${active}` : undefined}
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          className="w-full rounded-lg border border-border bg-background px-4 py-2 font-sans focus:ring-2 focus:ring-ring focus:outline-none"
        />
        {results && (
          <ul
            ref={list}
            id="search-results"
            role="listbox"
            className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto overscroll-contain rounded-lg border border-border bg-background py-1 shadow-lg"
          >
            {!results.length && (
              <li className="px-4 py-1.5 text-muted-foreground">No entries found</li>
            )}
            {results.map(({ key, slug, partOfSpeech }, i) => (
              <li
                key={key}
                id={`search-result-${i}`}
                role="option"
                aria-selected={i === active}
                className="flex cursor-pointer items-baseline gap-2 px-4 py-1.5 text-foreground/80 hover:bg-muted/50 aria-selected:bg-muted aria-selected:text-foreground"
                onClick={() => open(slug)}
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
    </dialog>
  );
}
