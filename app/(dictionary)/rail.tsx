import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { FAVORITE_PATH, followFavorites, readFavorites } from './favorites';

interface IconProps {
  label: string;
  className?: string;
  children: ReactNode;
}

function Icon({ label, className, children }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      role="img"
      aria-label={label}
      className={className}
    >
      {children}
    </svg>
  );
}

function HomeLink() {
  return (
    <a href="#">
      <Icon label="Home">
        <path d="M2.5 7.5 8 2.75l5.5 4.75M4 6.5v6.75h8V6.5" />
      </Icon>
    </a>
  );
}

function SearchButton({ onSearch }: { onSearch: () => void }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={onSearch}>
      <Icon label="Look up a word">
        <circle cx="7" cy="7" r="4.25" />
        <path d="m10.25 10.25 3.25 3.25" />
      </Icon>
    </button>
  );
}

interface Switches {
  /** Whether only the favorites are shown. */
  isFavorites: boolean;
  /** Whether the thesaurus is shown instead of the dictionary. */
  isThesaurus: boolean;
  onSwitchFavorites: () => void;
  onSwitchThesaurus: () => void;
}

function ThesaurusSwitch({ isThesaurus, onSwitchThesaurus }: Switches) {
  return (
    <button
      type="button"
      aria-pressed={isThesaurus}
      className="thesaurus-switch"
      onClick={onSwitchThesaurus}
    >
      <Icon label="Thesaurus">
        <path d="M2.5 6.25c1.8-2.2 3.7-2.2 5.5 0s3.7 2.2 5.5 0M2.5 10.75c1.8-2.2 3.7-2.2 5.5 0s3.7 2.2 5.5 0" />
      </Icon>
    </button>
  );
}

function FavoritesSwitch({ isFavorites, onSwitchFavorites }: Switches) {
  const favorites = useSyncExternalStore(followFavorites, readFavorites, () => '');
  return (
    <button
      type="button"
      aria-pressed={isFavorites}
      disabled={!favorites && !isFavorites}
      onClick={onSwitchFavorites}
    >
      <Icon label="Favorites">
        <path d={FAVORITE_PATH} />
      </Icon>
    </button>
  );
}

const THEMES = ['auto', 'dark', 'light'];

function switchTheme(): void {
  const { dataset } = document.documentElement;
  const theme = THEMES[(THEMES.indexOf(dataset.theme ?? '') + 1) % THEMES.length];
  dataset.theme = theme;
  localStorage.setItem('theme', theme);
}

/** Shows the theme in use. */
function ThemeSwitch() {
  return (
    <button type="button" onClick={switchTheme}>
      <Icon label="System theme" className="hidden in-data-[theme=auto]:block">
        <circle cx="8" cy="8" r="5.25" />
        <path d="M8 2.75a5.25 5.25 0 0 1 0 10.5z" fill="currentColor" />
      </Icon>
      <Icon label="Dark theme" className="hidden in-data-[theme=dark]:block">
        <path d="M13.25 9.5A5.5 5.5 0 1 1 6.5 2.75a4.4 4.4 0 0 0 6.75 6.75z" />
      </Icon>
      <Icon label="Light theme" className="hidden in-data-[theme=light]:block">
        <circle cx="8" cy="8" r="2.75" />
        <path d="M8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.06 1.06M11.54 11.54l1.06 1.06M3.4 12.6l1.06-1.06M11.54 4.46l1.06-1.06" />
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
export function Rail({
  pair,
  pairs,
  onSearch,
  ...switches
}: Switches & {
  pair: string;
  pairs: ReadonlyArray<string>;
  onSearch: () => void;
}) {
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
    <nav
      aria-label="Letters"
      className="rail"
      // Leaves the focus on the page, so that keys still scroll it.
      onMouseDown={(event) => event.preventDefault()}
    >
      <HomeLink />
      <SearchButton onSearch={onSearch} />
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
      <ThesaurusSwitch {...switches} />
      <FavoritesSwitch {...switches} />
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

export function Bar({ onSearch, ...switches }: Switches & { onSearch: () => void }) {
  return (
    <nav aria-label="Dictionary" className="bar">
      <HomeLink />
      <SearchButton onSearch={onSearch} />
      <ThesaurusSwitch {...switches} />
      <FavoritesSwitch {...switches} />
      <ThemeSwitch />
    </nav>
  );
}
