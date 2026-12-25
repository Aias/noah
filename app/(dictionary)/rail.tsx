import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      {children}
    </svg>
  );
}

function HomeLink() {
  return (
    <a href="#a" aria-label="Home">
      <Icon>
        <path d="M2.5 7.5 8 2.75l5.5 4.75M4 6.5v6.75h8V6.5" />
      </Icon>
    </a>
  );
}

function ThemeSwitch() {
  return (
    <button
      type="button"
      aria-label="Switch between light and dark"
      onClick={() => {
        const { dataset } = document.documentElement;
        const isDark = matchMedia('(prefers-color-scheme: dark)').matches;
        dataset.theme =
          (dataset.theme ?? (isDark ? 'dark' : 'light')) === 'dark' ? 'light' : 'dark';
      }}
    >
      <Icon>
        <circle cx="8" cy="8" r="5.25" />
        <path d="M8 2.75a5.25 5.25 0 0 1 0 10.5z" fill="currentColor" />
      </Icon>
    </button>
  );
}

const ALPHABET = Array.from('abcdefghijklmnopqrstuvwxyz');

/** Links to every letter, with something more after the current one. */
function Letters({ current, children }: { current: string; children: ReactNode }) {
  return (
    <ol>
      {ALPHABET.map((letter) => (
        <li key={letter}>
          <a href={`#${letter}`} aria-current={letter === current || undefined}>
            {letter.toUpperCase()}
          </a>
          {letter === current && children}
        </li>
      ))}
    </ol>
  );
}

/**
 * Letters beside the page. The current one opens into the pairs of letters that many words start
 * with, and the pair of the word in view.
 */
export function Rail({ pair, pairs }: { pair: string; pairs: ReadonlyArray<string> }) {
  const letter = pair.slice(0, 1);
  const own = Array.from(new Set(pairs).add(pair))
    .filter((other) => other.length === 2 && other.startsWith(letter))
    .sort();
  const marked = own.includes(pair) ? pair : own[0];
  const current = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const reveal = () => current.current?.scrollIntoView({ block: 'nearest' });
    reveal();
    addEventListener('resize', reveal);
    return () => removeEventListener('resize', reveal);
  }, [marked]);

  return (
    <nav aria-label="Letters" className="rail">
      <HomeLink />
      <Letters current={letter}>
        <ol>
          {own.map((other) => (
            <li key={other}>
              <a
                ref={other === marked ? current : undefined}
                href={`#${other}`}
                aria-current={other === marked || undefined}
              >
                {letter.toUpperCase() + other[1]}
              </a>
            </li>
          ))}
        </ol>
      </Letters>
      <ThemeSwitch />
    </nav>
  );
}

/** Letters at the edge of a phone. The page follows a finger that slides over them. */
export function Edge({ pair }: { pair: string }) {
  const [touched, setTouched] = useState<string>();
  function touch({ clientY, currentTarget }: PointerEvent<HTMLElement>) {
    const below = Array.from(currentTarget.querySelectorAll('li')).findIndex(
      (item) => clientY < item.getBoundingClientRect().bottom
    );
    const letter = ALPHABET.at(below);
    if (!letter || letter === touched) return;
    setTouched(letter);
    if (touched) location.replace(`#${letter}`);
    else location.assign(`#${letter}`);
  }
  const release = () => setTouched(undefined);
  return (
    <nav
      aria-label="Letters"
      className="edge"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        touch(event);
      }}
      onPointerMove={(event) => touched && touch(event)}
      onPointerUp={release}
      onPointerCancel={release}
      onDragStart={(event) => event.preventDefault()}
      onClick={(event) => event.detail && event.preventDefault()}
    >
      <Letters current={touched ?? pair.slice(0, 1)}>
        {touched && (
          <output className="scheme-dark dark:scheme-light">{touched.toUpperCase()}</output>
        )}
      </Letters>
    </nav>
  );
}

export function Bar({ onSearch }: { onSearch: () => void }) {
  return (
    <nav aria-label="Dictionary" className="bar">
      <HomeLink />
      <button type="button" aria-label="Look up a word" onClick={onSearch}>
        <Icon>
          <circle cx="7" cy="7" r="4.25" />
          <path d="m10.25 10.25 3.25 3.25" />
        </Icon>
      </button>
      <ThemeSwitch />
    </nav>
  );
}
