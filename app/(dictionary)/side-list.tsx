import { useEffect, useRef, type ReactNode } from 'react';

interface Row {
  key: string;
  /** Whether the row stands apart from the one before it. */
  startsGroup: boolean;
  content: ReactNode;
}

/** A list beside the page, which scrolls to the row nearest to what the reader sees. */
export function SideList({
  title,
  rows,
  nearest,
  isOver,
  isOpen,
}: {
  title: string;
  rows: ReadonlyArray<Row>;
  /** The key of that row. */
  nearest?: string;
  /** Whether it stands over the page, which leaves room for it. */
  isOver?: boolean;
  /** Whether a phone shows it. */
  isOpen?: boolean;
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
      data-over={isOver || undefined}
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
