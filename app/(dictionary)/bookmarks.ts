import { filingKey, headwordId } from './format';

/** Starts the address of a word among the reader's bookmarks, as in "/bookmarks/azure". */
export const BOOKMARKS = '/bookmarks/';
/** Readers' browsers have their bookmarks under this name. */
const STORED = 'favorites';
/** Ids of the headwords whose bookmarks changed since the account last heard of them. */
const UNSENT = 'unsent';
const ACCOUNT = 'account';

/** Draws a bookmark in a box of 16 by 16. */
export const BOOKMARK_PATH = 'M4.25 2.5h7.5v11L8 10.6l-3.75 2.9z';

/** Finds the headwords. A click selects one, and a click on the selected one bookmarks it. */
export const HEADWORD = '[data-start] > :nth-child(1 of .font-bold)';

/** What the browser stores under a name, or nothing if storage is blocked. */
export function read(name: string): string {
  try {
    return localStorage.getItem(name) ?? '';
  } catch {
    return '';
  }
}

function readIds(name: string): Set<string> {
  return new Set(read(name).split(' ').filter(Boolean));
}

export function write(name: string, value: string | Iterable<string>): void {
  localStorage.setItem(name, typeof value === 'string' ? value : Array.from(value).join(' '));
  // The browser tells only the other tabs.
  dispatchEvent(new Event('storage'));
}

/** Calls back when a tab changes what is stored, until the returned function is called. */
export function followStorage(onChange: () => void): () => void {
  addEventListener('storage', onChange);
  return () => removeEventListener('storage', onChange);
}

/** The ids of the bookmarked headwords with spaces between them. */
export function readBookmarks(): string {
  return read(STORED);
}

/** Fills the bookmarks on some pages that the reader has. */
export function markBookmarks(pages: Element): void {
  const ids = readIds(STORED);
  for (const button of pages.querySelectorAll<HTMLButtonElement>('.bookmark'))
    button.setAttribute('aria-pressed', `${ids.has(button.value)}`);
}

/** Whether a headword is a bookmark, or the headword that a meaning such as "bottom/1/8" belongs to. */
export function isBookmark(id: string): boolean {
  const [slug, number = '1'] = id.split('/');
  return readIds(STORED).has(headwordId(slug, Number(number) - 1));
}

export interface Bookmark {
  id: string;
  /** What puts it in the order of the book. */
  filing: string;
}

/** The bookmarks in the order of the book. */
export function sortBookmarks(stored: string): Bookmark[] {
  return stored
    .split(' ')
    .filter(Boolean)
    .map((id) => ({ id, filing: filingKey(id.split('/')[0]) }))
    .sort((a, b) => a.filing.localeCompare(b.filing) || a.id.localeCompare(b.id));
}

/** The id of a headword if it is a bookmark, or of the bookmark after it, or of the last one. */
export function bookmarkNear(id: string): string {
  const bookmarks = sortBookmarks(readBookmarks());
  const filing = filingKey(id.split('/')[0]);
  const near = bookmarks.find((other) => other.filing >= filing) ?? bookmarks.at(-1);
  return isBookmark(id) || !near ? id : near.id;
}

/** The email address of the account that the bookmarks are saved in, if the reader signed in. */
export function readAccount(): string {
  return read(ACCOUNT);
}

export function toggleBookmark(id: string): void {
  const ids = readIds(STORED);
  if (!ids.delete(id)) ids.add(id);
  write(STORED, ids);
  if (!readAccount()) return;
  write(UNSENT, readIds(UNSENT).add(id));
  void syncBookmarks();
}

/** Saves the bookmarks of this browser in the account from now on, beside those it has. */
export function joinAccount(email: string): void {
  write(UNSENT, readBookmarks());
  write(ACCOUNT, email);
}

/** Leaves the bookmarks to the account that the reader signed out of. */
export function leaveAccount(): void {
  for (const name of [STORED, UNSENT, ACCOUNT]) write(name, '');
}

/** Leaves the bookmarks to this browser, when the reader has no account any more. */
export function keepBookmarks(): void {
  for (const name of [UNSENT, ACCOUNT]) write(name, '');
}

async function request(options?: RequestInit): Promise<Response> {
  const response = await fetch('/api/bookmarks', options);
  // The bookmarks stay in the browser until the reader signs in again.
  if (response.status === 401) write(ACCOUNT, '');
  if (!response.ok) throw new Error(`The bookmarks did not load: ${response.status}`);
  return response;
}

async function sync(): Promise<void> {
  if (!readAccount()) return;
  const sent = Array.from(readIds(UNSENT));
  if (sent.length) {
    const marked = readIds(STORED);
    const [add, remove] = [
      sent.filter((id) => marked.has(id)),
      sent.filter((id) => !marked.has(id)),
    ];
    await request({
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ add, remove }),
    });
    const unsent = readIds(UNSENT);
    const now = readIds(STORED);
    for (const id of sent) if (now.has(id) === marked.has(id)) unsent.delete(id);
    write(UNSENT, unsent);
  }
  const saved: Array<{ id: string }> = await (await request()).json();
  const ids = new Set(saved.map(({ id }) => id));
  const now = readIds(STORED);
  for (const id of readIds(UNSENT)) {
    if (now.has(id)) ids.add(id);
    else ids.delete(id);
  }
  write(STORED, ids);
}

let syncing = Promise.resolve();

/** Exchanges the changes with the account. What fails to arrive goes with the next exchange. */
export function syncBookmarks(): Promise<void> {
  return (syncing = syncing.then(sync).catch(() => undefined));
}
