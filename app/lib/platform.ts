/** Whether shortcuts use ⌘ instead of Ctrl. */
export function isMac(): boolean {
  return /^(?:Mac|iP)/.test(navigator.platform);
}

/** The name of a shortcut with a letter. */
export function commandKey(letter: string): string {
  return isMac() ? `⌘${letter}` : `Ctrl+${letter}`;
}

/** Whether a key has another use, in a dialog or a search. */
export function isTaken({ target }: KeyboardEvent): boolean {
  return (
    document.querySelector('dialog[open]') !== null ||
    (target instanceof Element && target.matches('[role=combobox]'))
  );
}

/** Whether the keys are a browser's own for a search. */
export function isSearchShortcut({ key, altKey, metaKey, ctrlKey }: KeyboardEvent): boolean {
  const isCommand = isMac() ? metaKey && !ctrlKey : ctrlKey;
  return isCommand && !altKey && ['f', 'k', '/'].includes(key);
}

/** Whether the window is as narrow as a phone, where the lists cover the page. */
export function isPhone(): boolean {
  return matchMedia('(width < 40rem)').matches;
}
