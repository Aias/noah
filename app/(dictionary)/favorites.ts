const STORAGE_KEY = 'favorites';

/** Draws the mark of a favorite in a box of 16 by 16. */
export const FAVORITE_PATH = 'M4.25 2.5h7.5v11L8 10.6l-3.75 2.9z';

/** Finds the headwords, which a click marks as favorites. */
export const HEADWORD = '[data-start] > :nth-child(1 of .font-bold)';

/** The slugs of the reader's favorites with spaces between them, or nothing if storage is blocked. */
export function readFavorites(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function toggleFavorite(slug: string): void {
  const slugs = new Set(readFavorites().split(' ').filter(Boolean));
  if (!slugs.delete(slug)) slugs.add(slug);
  localStorage.setItem(STORAGE_KEY, Array.from(slugs).join(' '));
  // The browser tells only the other tabs.
  dispatchEvent(new Event('storage'));
}

/** Calls back when a tab changes the favorites, until the returned function is called. */
export function followFavorites(onChange: () => void): () => void {
  addEventListener('storage', onChange);
  return () => removeEventListener('storage', onChange);
}
