import { useEffect, useRef, type ReactNode } from 'react';
import { hrefOf } from './format';

interface Row {
  /** The address that it opens. */
  address: string;
  name: ReactNode;
  /** What stands at the end of the row, after the dots: a number, or parts of speech. */
  end: ReactNode;
  /** Whether the row stands apart from the one before it. */
  startsGroup: boolean;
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

export function ListLink({
  address,
  isCurrent,
  onOpen,
  children,
}: Pick<ListProps, 'onOpen'> & { address: string; isCurrent: boolean; children: ReactNode }) {
  return (
    <a href={hrefOf(address)} aria-current={isCurrent || undefined} onClick={onOpen}>
      {children}
    </a>
  );
}

/** A list beside the page, which scrolls to the row nearest to what the reader sees. */
export function SideList({
  title,
  rows,
  current,
  nearest = current,
  isOpen,
  onOpen,
}: Omit<ListProps, 'current'> & {
  title: string;
  rows: ReadonlyArray<Row>;
  /** The address of the row that the reader sees the page of. */
  current?: string;
  /** The address of the row nearest to it, if the page has none. */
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
        {rows.map(({ address, name, end, startsGroup }, i) => (
          <li
            key={address}
            ref={address === nearest ? row : undefined}
            className={i && startsGroup ? 'mt-4' : undefined}
          >
            <ListLink address={address} isCurrent={address === current} onOpen={onOpen}>
              {name}
            </ListLink>
            <span className={typeof end === 'number' ? undefined : 'italic'}>
              {typeof end === 'number' ? end.toLocaleString('en') : end}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
