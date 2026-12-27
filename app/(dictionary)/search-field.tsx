import {
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type SubmitEvent,
} from 'react';

export type Open = (slug: string, isThesaurus?: boolean) => void;

/** A search field with its results below it. The arrow keys move through them, in rows if they have columns. */
export function SearchField<Result extends { slug: string }>({
  label,
  none,
  listClassName,
  search,
  children,
  onOpen,
}: {
  label: string;
  /** Says that nothing was found. */
  none: string;
  listClassName: string;
  search: (text: string) => Promise<Result[]>;
  children: (result: Result) => ReactNode;
  onOpen: Open;
}) {
  const list = useRef<HTMLUListElement>(null);
  /** The results for what was typed last, so that a quick Enter opens the right one. */
  const latest = useRef<Promise<Result[]>>(Promise.resolve([]));
  const [results, setResults] = useState<Result[]>();
  const [active, setActive] = useState(0);

  function type({ target: { value } }: ChangeEvent<HTMLInputElement>) {
    const isEmpty = !value.trim();
    const found = isEmpty ? Promise.resolve([]) : search(value);
    latest.current = found;
    void found.then((results) => {
      if (latest.current !== found) return;
      setActive(0);
      setResults(isEmpty ? undefined : results);
    });
  }

  async function submit(event: SubmitEvent | KeyboardEvent, isThesaurus = false) {
    event.preventDefault();
    const found = await latest.current;
    if (found.length) onOpen(found[active].slug, isThesaurus);
  }

  function press(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void submit(event, true);
    if (!results?.length || !list.current) return;
    const columns = getComputedStyle(list.current).gridTemplateColumns.split(' ').length;
    const across = columns > 1 ? 1 : 0;
    const step = { ArrowDown: columns, ArrowUp: -columns, ArrowRight: across, ArrowLeft: -across }[
      event.key
    ];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + results.length) % results.length;
    setActive(next);
    list.current.children[next].scrollIntoView({ block: 'nearest' });
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <input
        onChange={type}
        onKeyDown={press}
        placeholder={`${label}…`}
        aria-label={label}
        aria-expanded={!!results}
        aria-controls="search-results"
        aria-activedescendant={results?.length ? `search-result-${active}` : undefined}
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        className="w-full px-4 py-2 font-sans outline-none"
      />
      {results && !results.length && (
        <p className="border-t border-border px-4 py-2.5 font-sans text-muted-foreground">
          {none}
        </p>
      )}
      {!!results?.length && (
        <ul
          ref={list}
          id="search-results"
          role="listbox"
          className={`overflow-y-auto overscroll-contain border-t border-border ${listClassName}`}
        >
          {results.map((result, i) => (
            <li
              key={result.slug}
              id={`search-result-${i}`}
              role="option"
              aria-selected={i === active}
              className="cursor-pointer text-foreground/80 hover:bg-muted/50 aria-selected:bg-muted aria-selected:text-foreground"
              onClick={() => onOpen(result.slug)}
            >
              {children(result)}
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
