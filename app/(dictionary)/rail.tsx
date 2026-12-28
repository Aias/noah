import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { isMac } from '~/lib/platform';
import { ACCOUNT_MENU } from './account-menu';
import {
  BOOKMARK_PATH,
  BOOKMARKS,
  followStorage,
  readAccount,
  readBookmarks,
  sortBookmarks,
  type Bookmark,
} from './bookmarks';
import { GALLERY, hrefOf } from './format';
import { Icon } from './svg-icon';
import { HOVER_DELAY } from './words';

/** An icon whose name stands beside it in the rail, under the pointer or the focus. */
function NamedIcon({
  label,
  shortcut,
  children,
}: {
  label: string;
  shortcut?: string;
  children: ReactNode;
}) {
  return (
    <>
      <Icon label={label}>{children}</Icon>
      <span
        aria-hidden
        className="popout tooltip scheme-dark dark:scheme-light"
        style={{ transitionDelay: `${HOVER_DELAY}ms` }}
      >
        {label}
        {shortcut && <span className="font-normal text-muted-foreground"> ({shortcut})</span>}
      </span>
    </>
  );
}

interface Controls {
  /** Whether the pictures by subject are in view. */
  isGallery: boolean;
  /** Whether the pages contain only the bookmarks. */
  isBookmarks: boolean;
  /** Whether the thesaurus is shown instead of the dictionary. */
  isThesaurus: boolean;
  /** Hears that a link opens a page. */
  onOpen: () => void;
  onSearch: () => void;
  onSwitchBookmarks: () => void;
  onSwitchThesaurus: () => void;
}

function HomeLink({ onOpen }: Controls) {
  return (
    <a href="#" onClick={onOpen}>
      <NamedIcon label="Home">
        <path d="M2.5 7.5 8 2.75l5.5 4.75M4 6.5v6.75h8V6.5" />
      </NamedIcon>
    </a>
  );
}

const followNothing = () => () => {};

function SearchButton({ isGallery, onSearch }: Controls) {
  const hasCommandKey = useSyncExternalStore(followNothing, isMac, () => true);
  return (
    <button type="button" aria-haspopup="dialog" aria-keyshortcuts="/" onClick={onSearch}>
      <NamedIcon
        label={isGallery ? 'Search the pictures' : 'Look up a word'}
        shortcut={hasCommandKey ? '⌘F' : 'Ctrl+F'}
      >
        <circle cx="7" cy="7" r="4.25" />
        <path d="m10.25 10.25 3.25 3.25" />
      </NamedIcon>
    </button>
  );
}

function GalleryLink({ isGallery, onOpen }: Controls) {
  return (
    <a
      href={hrefOf(GALLERY)}
      aria-current={isGallery || undefined}
      aria-keyshortcuts="P"
      onClick={onOpen}
    >
      <NamedIcon label="A Classified Selection of Pictorial Illustrations" shortcut="P">
        <rect x="2.25" y="3" width="11.5" height="10" />
        <path d="m2.25 11 3.5-3.5 2.75 2.75 1.75-1.75 3.5 3.25" />
        <circle cx="10.75" cy="5.75" r=".75" />
      </NamedIcon>
    </a>
  );
}

function ThesaurusSwitch({ isThesaurus, onSwitchThesaurus }: Controls) {
  return (
    <button
      type="button"
      aria-pressed={isThesaurus}
      aria-keyshortcuts="T"
      className="thesaurus-switch"
      onClick={onSwitchThesaurus}
    >
      <NamedIcon label="Thesaurus" shortcut="T">
        <path d="M2.5 6.25c1.8-2.2 3.7-2.2 5.5 0s3.7 2.2 5.5 0M2.5 10.75c1.8-2.2 3.7-2.2 5.5 0s3.7 2.2 5.5 0" />
      </NamedIcon>
    </button>
  );
}

const useStoredBookmarks = () => useSyncExternalStore(followStorage, readBookmarks, () => '');

function BookmarksSwitch({ isBookmarks, onSwitchBookmarks }: Controls) {
  const bookmarks = useStoredBookmarks();
  return (
    <button
      type="button"
      aria-pressed={isBookmarks}
      aria-keyshortcuts="B"
      disabled={!bookmarks && !isBookmarks}
      onClick={onSwitchBookmarks}
    >
      <NamedIcon label="Bookmarks" shortcut="B">
        <path d={BOOKMARK_PATH} />
      </NamedIcon>
    </button>
  );
}

/** Shows the word in view in a small window over the reader's other windows. */
async function openFloatingWindow(): Promise<void> {
  const floating = await documentPictureInPicture.requestWindow({ width: 380, height: 520 });
  // A link in a frame changes only the frame. In the window itself it would close the window.
  const frame = document.createElement('iframe');
  frame.title = 'Dictionary';
  frame.src = `/floating${location.hash.replace(BOOKMARKS, '')}`;
  const { backgroundColor } = getComputedStyle(document.body);
  frame.style.cssText = `position: fixed; inset: 0; width: 100%; height: 100%; border: 0; background: ${backgroundColor}`;
  floating.document.body.append(frame);
}

const canFloat = () => 'documentPictureInPicture' in window;

/** Moves the focus to the search in the floating window, if it is open. */
export function focusFloatingSearch(): boolean {
  const floating = canFloat() ? documentPictureInPicture.window : null;
  const frame = floating?.document.querySelector('iframe');
  const field = frame?.contentDocument?.querySelector('input');
  floating?.focus();
  field?.focus();
  return !!field;
}

function FloatingWindowButton() {
  const isShown = useSyncExternalStore(followNothing, canFloat, () => false);
  return (
    isShown && (
      <button type="button" aria-keyshortcuts="F" onClick={() => void openFloatingWindow()}>
        <NamedIcon label="Floating window" shortcut="F">
          <path d="M6.5 12.5h-4v-9h11v4" />
          <path d="M8.5 9.5h5v3.5h-5z" fill="currentColor" />
        </NamedIcon>
      </button>
    )
  );
}

function AccountButton() {
  const account = useSyncExternalStore(followStorage, readAccount, () => '');
  return (
    <button type="button" popoverTarget={ACCOUNT_MENU} data-signed-in={account ? '' : undefined}>
      <Icon label="Account and theme">
        <circle cx="8" cy="5.25" r="2.75" />
        <path d="M2.75 13.5a5.25 4.5 0 0 1 10.5 0z" />
      </Icon>
    </button>
  );
}

const ALPHABET = Array.from('abcdefghijklmnopqrstuvwxyz');

/** The bookmarks in the order of the book, if the pages contain only those. */
function useBookmarksInView(isBookmarks: boolean): Bookmark[] | undefined {
  const stored = useStoredBookmarks();
  return isBookmarks ? sortBookmarks(stored) : undefined;
}

/** The address of the first word with some letters at its start, unless no bookmark has them. */
function hrefTo(letters: string, bookmarks?: ReadonlyArray<Bookmark>): string | undefined {
  if (!bookmarks) return `#${letters}`;
  const first = bookmarks.find(({ filing }) => filing.startsWith(letters));
  return first && hrefOf(BOOKMARKS + first.id);
}

/** Links to every letter, each with something more after it. */
function Letters({
  current,
  bookmarks,
  children,
}: {
  current: string;
  bookmarks?: ReadonlyArray<Bookmark>;
  children: (letter: string) => ReactNode;
}) {
  return (
    <ol>
      {ALPHABET.map((letter) => {
        const href = hrefTo(letter, bookmarks);
        return (
          <li key={letter}>
            <a
              href={href}
              aria-disabled={!href || undefined}
              aria-current={letter === current || undefined}
            >
              {letter.toUpperCase()}
            </a>
            {children(letter)}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Letters beside the page. The current one opens into the pairs of letters that many words start
 * with and the pair of the word in view, or into those of the bookmarks if only they are in view.
 */
export function Rail({
  pair,
  pairs,
  ...controls
}: Controls & {
  pair: string;
  pairs: ReadonlyArray<string>;
}) {
  const letter = pair.slice(0, 1);
  const bookmarks = useBookmarksInView(controls.isBookmarks);
  const starts = bookmarks?.map(({ filing }) => filing.slice(0, 2)) ?? [...pairs, pair];
  const shown = Array.from(new Set(starts))
    .filter((other) => other.length === 2)
    .sort();
  const marked = shown.includes(pair)
    ? pair
    : letter && shown.find((other) => other.startsWith(letter));
  const current = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const link = current.current;
    const list = link?.closest('.rail > ol');
    if (!link || !list) return;
    // Follows the link while the pairs open and close around it.
    const resizing = new ResizeObserver(() => link.scrollIntoView({ block: 'nearest' }));
    resizing.observe(link);
    resizing.observe(list);
    return () => resizing.disconnect();
  }, [marked]);

  return (
    <nav
      aria-label="Letters"
      className="rail"
      // Leaves the focus on the page, so that keys still scroll it.
      onMouseDown={(event) => event.preventDefault()}
    >
      <HomeLink {...controls} />
      <SearchButton {...controls} />
      <Letters current={letter} bookmarks={bookmarks}>
        {(first) => (
          <ol>
            {shown
              .filter((other) => other.startsWith(first))
              .map((other) => (
                <li key={other}>
                  <a
                    ref={other === marked ? current : undefined}
                    href={hrefTo(other, bookmarks)}
                    aria-current={other === marked || undefined}
                  >
                    {first.toUpperCase() + other[1]}
                  </a>
                </li>
              ))}
          </ol>
        )}
      </Letters>
      <GalleryLink {...controls} />
      <ThesaurusSwitch {...controls} />
      <BookmarksSwitch {...controls} />
      <FloatingWindowButton />
      <AccountButton />
    </nav>
  );
}

/** Letters at the edge of a phone. The page follows a finger that slides over them. */
export function Edge({ pair, isBookmarks }: { pair: string; isBookmarks: boolean }) {
  const [touched, setTouched] = useState<string>();
  const bookmarks = useBookmarksInView(isBookmarks);
  function touch({ clientY, currentTarget }: PointerEvent<HTMLElement>) {
    const below = Array.from(currentTarget.querySelectorAll('li')).findIndex(
      (item) => clientY < item.getBoundingClientRect().bottom
    );
    const letter = ALPHABET.at(below);
    const href = letter && hrefTo(letter, bookmarks);
    if (!href || letter === touched) return;
    setTouched(letter);
    if (touched) location.replace(href);
    else location.assign(href);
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
      <Letters current={touched ?? pair.slice(0, 1)} bookmarks={bookmarks}>
        {(letter) =>
          letter === touched && (
            <output className="popout scheme-dark dark:scheme-light">{letter.toUpperCase()}</output>
          )
        }
      </Letters>
    </nav>
  );
}

export function Bar(controls: Controls) {
  return (
    <nav aria-label="Dictionary" className="bar">
      <HomeLink {...controls} />
      <SearchButton {...controls} />
      <GalleryLink {...controls} />
      <ThesaurusSwitch {...controls} />
      <BookmarksSwitch {...controls} />
      <AccountButton />
    </nav>
  );
}
