/** Whether shortcuts use ⌘ instead of Ctrl. */
export function isMac(): boolean {
  return /^(?:Mac|iP)/.test(navigator.platform);
}
