import { useEffect, useRef, type ReactNode } from 'react';
import { hrefOf } from './format';

interface Row {
  key: string;
  /** Whether the row stands apart from the one before it. */
  startsGroup: boolean;
  content: ReactNode;
}

/** What a list beside the page shows and hears. */
export interface ListProps {
  /** The id of the headword or section in view, or the address of the author or label. */
  current: string;
  /** Whether a phone shows it. */
  isOpen: boolean;
  /** Hears that a link opens a page. */
  onOpen: () => void;
}

/** A list beside the page, which scrolls to the row nearest to what the reader sees. */
export function SideList({
  title,
  rows,
  nearest,
  isOpen,
}: Pick<ListProps, 'isOpen'> & {
  title: string;
  rows: ReadonlyArray<Row>;
  /** The key of that row. */
  nearest?: string;
}) {
  const row = useRef<HTMLLIElement>(null);

  useEffect(() => {
    // The list keeps still under the pointer.
    if (row.current?.closest('nav:hover')) return;
    row.current?.scrollIntoView({ block: 'center' });
  }, [nearest, isOpen]);

  return (
    <nav
      aria-label={title}
      className="side-list"
      data-open={isOpen || undefined}
      // Leaves the focus on the page, so that keys still scroll it.
      onMouseDown={(event) => event.preventDefault()}
    >
      <h2>{title}</h2>
      <ol>
        {rows.map(({ key, startsGroup, content }, i) => (
          <li
            key={key}
            ref={key === nearest ? row : undefined}
            className={i && startsGroup ? 'mt-4' : undefined}
          >
            {content}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The authors or the labels, whose pages contain only the meanings that belong to one. */
export function SelectionList({
  title,
  rows,
  current,
  isOpen,
  onOpen,
}: ListProps & {
  title: string;
  rows: ReadonlyArray<{ address: string; name: ReactNode; count: number; startsGroup: boolean }>;
}) {
  return (
    <SideList
      title={title}
      nearest={current}
      isOpen={isOpen}
      rows={rows.map(({ address, name, count, startsGroup }) => ({
        key: address,
        startsGroup,
        content: (
          <>
            <a
              href={hrefOf(address)}
              aria-current={address === current || undefined}
              onClick={onOpen}
            >
              {name}
            </a>
            <i className="not-italic">{count.toLocaleString('en')}</i>
          </>
        ),
      }))}
    />
  );
}
