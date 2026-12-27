import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { authClient, PROVIDERS, signInOverPage } from '~/lib/auth-client';
import { AccountDialog } from './account-dialog';
import { followStorage, leaveAccount, readAccount } from './bookmarks';
import { Icon } from './svg-icon';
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

/** Opens the menu while a mouse rests on its button or on the menu. */
function followPointer(menu: HTMLElement): () => void {
  let timer = 0;
  function rest({ target, pointerType }: PointerEvent) {
    if (pointerType === 'touch' || !(target instanceof Element)) return;
    clearTimeout(timer);
    const source = target.closest<HTMLElement>(`[popovertarget="${ACCOUNT_MENU}"]`);
    if (source) timer = window.setTimeout(() => menu.showPopover({ source }), HOVER_DELAY);
    else if (!menu.contains(target))
      timer = window.setTimeout(() => menu.hidePopover(), HOVER_DELAY);
  }
  document.addEventListener('pointerover', rest);
  return () => {
    clearTimeout(timer);
    document.removeEventListener('pointerover', rest);
  };
}

export function AccountMenu() {
  const menu = useRef<HTMLDivElement>(null);
  const account = useSyncExternalStore(followStorage, readAccount, () => '');
  const current = useSyncExternalStore(followStorage, readTheme, () => 'auto');
  const [isManaging, setIsManaging] = useState(false);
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
        <div role="group" aria-label="Theme" className="flex gap-1 px-3 pb-1">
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
        <div className="border-t border-border pt-1">
          {account ? (
            <>
              <p className="px-4 py-1.5 text-muted-foreground">{account}</p>
              <button type="button" className={ITEM} onClick={() => setIsManaging(true)}>
                API and apps…
              </button>
              <button type="button" className={ITEM} onClick={() => void signOut()}>
                Sign out
              </button>
            </>
          ) : (
            PROVIDERS.map(({ provider, name }) => (
              <button
                key={provider}
                type="button"
                className={ITEM}
                onClick={() => void signInOverPage(provider)}
              >
                Sign in with {name}
              </button>
            ))
          )}
        </div>
      </div>
      {isManaging && <AccountDialog onClose={() => setIsManaging(false)} />}
    </>
  );
}
