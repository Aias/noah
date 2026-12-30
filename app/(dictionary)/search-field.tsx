import {
  Fragment,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type SubmitEvent,
} from 'react';
import { flushSync } from 'react-dom';

export type Open = (slug: string, isThesaurus?: boolean) => void;

/** What the parts around a field can do with it. */
export interface SearchFieldHandle {
  /** Looks for another text in place of what was typed. */
  find: (text: string) => void;
  /** Makes one of the results the active one. */
  select: (index: number) => void;
  /** Lets the reader type another text over what is there. */
  focus: () => void;
}

/** How many results are drawn at first, and each time that the reader comes to the end of them. */
const DRAWN = 100;

/** A search field with its results below it. The arrow keys move through them, in rows if they have columns. */
export function SearchField<Result extends { slug: string }>({
  label,
  none,
  start = '',
  fieldClassName,
  listClassName = '',
  aside,
  below,
  note,
  also = [],
  heading,
  more,
  handle,
  search,
  filter = () => true,
  children,
  onOpen,
}: {
  label: string;
  /** Says that nothing was found. */
  none?: string;
  /** The text to look for at first. */
  start?: string;
  /** For the field and what is below it. */
  fieldClassName?: string;
  listClassName?: string;
  /** What stands after the text in the field. */
  aside?: ReactNode;
  /** What stands below the field, in the same box. */
  below?: ReactNode;
  /** What the reader should know about the results, between them and the box. */
  note?: ReactNode;
  /** Results of another kind for the same text, which come later and stand below the others. */
  also?: Result[];
  /** What stands above a result and those after it that have the same. */
  heading?: (result: Result) => string | undefined;
  /** Another search for the same text, below the results. */
  more?: { label: (text: string) => ReactNode; onChoose: (text: string) => void };
  handle?: Ref<SearchFieldHandle>;
  search: (text: string) => Promise<Result[]>;
  /** Whether a result is in the list. */
  filter?: (result: Result) => boolean;
  children: (result: Result) => ReactNode;
  onOpen: (result: Result, isThesaurus: boolean, index: number) => void;
}) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  /** The results for what was typed last, so that a quick Enter opens the right one. */
  const latest = useRef<Promise<Result[]>>(Promise.resolve([]));
  const [found, setFound] = useState<{ text: string; results: Result[] }>();
  const [active, setActive] = useState(0);
  const [drawn, setDrawn] = useState(DRAWN);
  const first = found?.results.filter(filter);
  const others = also.filter(filter);
  const results = first && [...first, ...others];

  function find(text: string) {
    const isEmpty = !text.trim();
    const results = search(text).then((results) => (isEmpty ? [] : results));
    latest.current = results;
    void results.then((all) => {
      if (latest.current !== results) return;
      setActive(0);
      setDrawn(DRAWN);
      setFound(isEmpty ? undefined : { text, results: all });
      list.current?.scrollTo(0, 0);
    });
  }

  function select(index: number) {
    flushSync(() => {
      setActive(index);
      setDrawn(Math.max(drawn, index + 1));
    });
    list.current?.querySelectorAll('[role=option]')[index]?.scrollIntoView({ block: 'nearest' });
  }

  useImperativeHandle(handle, () => ({
    find(text) {
      if (field.current) field.current.value = text;
      find(text);
    },
    select,
    focus() {
      field.current?.focus();
      field.current?.select();
    },
  }));

  useEffect(() => {
    field.current?.select();
    if (start) find(start);
  }, []);

  function open(result: Result, index: number, isThesaurus = false) {
    setActive(index);
    onOpen(result, isThesaurus, index);
  }

  async function submit(event: SubmitEvent | KeyboardEvent, isThesaurus = false) {
    event.preventDefault();
    const results = [...(await latest.current).filter(filter), ...others];
    if (results.length) open(results[active], active, isThesaurus);
    else if (field.current?.value) more?.onChoose(field.current.value);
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
    select((active + step + results.length) % results.length);
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <div className={fieldClassName}>
        <div className="flex items-center">
          <input
            ref={field}
            autoFocus
            defaultValue={start}
            onChange={({ target }: ChangeEvent<HTMLInputElement>) => find(target.value)}
            onKeyDown={press}
            placeholder={`${label}…`}
            aria-label={label}
            aria-expanded={!!results}
            aria-controls={id}
            aria-activedescendant={results?.length ? `${id}-${active}` : undefined}
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            className="min-w-0 flex-1 px-4 py-2 font-sans outline-none"
          />
          {aside}
        </div>
        {below}
      </div>
      {note}
      {none && results && !results.length && (
        <p className="border-t border-border px-4 py-2.5 font-sans text-muted-foreground">{none}</p>
      )}
      {!!results?.length && (
        <ul
          ref={list}
          id={id}
          role="listbox"
          className={`overflow-y-auto overscroll-contain border-t border-border ${listClassName}`}
          onScroll={({ currentTarget: { scrollTop, clientHeight, scrollHeight } }) => {
            if (scrollTop + 2 * clientHeight > scrollHeight && drawn < results.length)
              setDrawn(drawn + DRAWN);
          }}
        >
          {results.slice(0, drawn).map((result, i) => (
            <Fragment key={result.slug}>
              {heading?.(result) && (!i || heading(results[i - 1]) !== heading(result)) && (
                <li
                  role="presentation"
                  className="border-border px-4 pt-2 pb-0.5 font-sans text-sm text-muted-foreground not-first:mt-1 not-first:border-t not-first:pt-2.5 [&+li]:scroll-mt-10"
                >
                  {heading(result)}
                </li>
              )}
              <li
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                className="cursor-pointer text-foreground/80 hover:bg-muted/50 aria-selected:bg-muted aria-selected:text-foreground"
                onClick={() => open(result, i)}
              >
                {children(result)}
              </li>
            </Fragment>
          ))}
        </ul>
      )}
      {more && found && (
        <button
          type="button"
          onClick={() => more.onChoose(found.text)}
          className="flex w-full cursor-pointer justify-between gap-4 border-t border-border px-4 py-2.5 text-start font-sans text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground"
        >
          {more.label(found.text)}
        </button>
      )}
    </form>
  );
}
