/** Whether shortcuts use ⌘ instead of Ctrl. */
export function isMac(): boolean {
  return /^(?:Mac|iP)/.test(navigator.platform);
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
