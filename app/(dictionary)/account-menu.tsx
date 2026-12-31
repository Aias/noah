import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { authClient } from '~/lib/auth-client';
import { AccountDialog } from './account-dialog';
import { followStorage, leaveAccount, readAccount } from './bookmarks';
import { setPurist, usePurist } from './purist';
import { SignInDialog } from './sign-in-dialog';
import { Icon } from './svg-icon';
import { Switch } from './switch';
import { TextSizeSlider } from './text-size-slider';
import { HOVER_DELAY } from './words';

/** The menu that a button with this `popoverTarget` opens. */
export const ACCOUNT_MENU = 'account-menu';

const ITEM = 'w-full cursor-pointer px-4 py-1.5 text-left hover:bg-muted';

const THEMES = [
  {
    theme: 'auto',
    label: 'System theme',
    drawing: (
      <>
        <circle cx="8" cy="8" r="5.25" />
        <path d="M8 2.75a5.25 5.25 0 0 1 0 10.5z" fill="currentColor" />
      </>
    ),
  },
  {
    theme: 'light',
    label: 'Light theme',
    drawing: (
      <>
        <circle cx="8" cy="8" r="2.75" />
        <path d="M8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.06 1.06M11.54 11.54l1.06 1.06M3.4 12.6l1.06-1.06M11.54 4.46l1.06-1.06" />
      </>
    ),
  },
  {
    theme: 'dark',
    label: 'Dark theme',
    drawing: <path d="M13.25 9.5A5.5 5.5 0 1 1 6.5 2.75a4.4 4.4 0 0 0 6.75 6.75z" />,
  },
];

function readTheme(): string | undefined {
  return document.documentElement.dataset.theme;
}

function chooseTheme(theme: string): void {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('theme', theme);
  dispatchEvent(new Event('storage'));
}

/** Opens the menu while a mouse rests on its button or on the menu. A click closes it again. */
function followPointer(menu: HTMLElement): () => void {
  const stopped = new AbortController();
  const { signal } = stopped;
  const buttonAt = (target: EventTarget | null) =>
    target instanceof Element
      ? target.closest<HTMLElement>(`[popovertarget="${ACCOUNT_MENU}"]`)
      : null;
  let timer = 0;
  /** Whether it opened under a mouse, whose first click then leaves it open. */
  let isRested = false;
  document.addEventListener(
    'pointerover',
    ({ target, relatedTarget, pointerType }) => {
      const source = buttonAt(target);
      if (pointerType === 'touch' || (source && source === buttonAt(relatedTarget))) return;
      clearTimeout(timer);
      if (source)
        timer = window.setTimeout(() => {
          isRested = true;
          menu.showPopover({ source });
        }, HOVER_DELAY);
      else if (target instanceof Node && !menu.contains(target))
        timer = window.setTimeout(() => menu.hidePopover(), HOVER_DELAY);
    },
    { signal }
  );
  document.addEventListener(
    'click',
    (event) => {
      if (!buttonAt(event.target)) return;
      clearTimeout(timer);
      if (isRested && menu.matches(':popover-open')) event.preventDefault();
      isRested = false;
    },
    { signal }
  );
  return () => {
    clearTimeout(timer);
    stopped.abort();
  };
}

export function AccountMenu() {
  const menu = useRef<HTMLDivElement>(null);
  const account = useSyncExternalStore(followStorage, readAccount, () => '');
  const current = useSyncExternalStore(followStorage, readTheme, () => 'auto');
  const isPurist = usePurist();
  const [dialog, setDialog] = useState<'access' | 'sign-in'>();
  useEffect(() => (menu.current ? followPointer(menu.current) : undefined), []);

  async function signOut() {
    await authClient.signOut();
    leaveAccount();
  }

  return (
    <>
      <div
        ref={menu}
        id={ACCOUNT_MENU}
        popover="auto"
        className="inset-auto m-1 min-w-44 panel py-1 font-sans text-[0.8125rem] [position-area:right_span-top] max-sm:[position-area:top_span-left]"
        onClick={() => menu.current?.hidePopover()}
      >
        <div role="group" aria-label="Theme" className="flex gap-1 px-3 pt-2 pb-1">
          {THEMES.map(({ theme, label, drawing }) => (
            <button
              key={theme}
              type="button"
              aria-pressed={theme === current}
              className="flex flex-1 cursor-pointer justify-center rounded-xs py-1.5 text-muted-foreground hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
              onClick={(event) => {
                event.stopPropagation();
                chooseTheme(theme);
              }}
            >
              <Icon label={label} className="size-4">
                {drawing}
              </Icon>
            </button>
          ))}
        </div>
        <TextSizeSlider />
        <div className="pb-2" onClick={(event) => event.stopPropagation()}>
          <Switch isOn={isPurist} onChange={setPurist}>
            Purist mode
            <small className="block text-[0.6875rem] leading-[1.3] text-muted-foreground">
              1913 text only
            </small>
          </Switch>
        </div>
        <div className="border-t border-border pt-1">
          {account ? (
            <>
              <p className="px-4 py-1.5 text-muted-foreground">{account}</p>
              <button type="button" className={ITEM} onClick={() => setDialog('access')}>
                API and apps…
              </button>
              <button type="button" className={ITEM} onClick={() => void signOut()}>
                Sign out
              </button>
            </>
          ) : (
            <button type="button" className={ITEM} onClick={() => setDialog('sign-in')}>
              Sign in…
            </button>
          )}
        </div>
      </div>
      {dialog === 'access' && <AccountDialog onClose={() => setDialog(undefined)} />}
      {dialog === 'sign-in' && <SignInDialog onClose={() => setDialog(undefined)} />}
    </>
  );
}
