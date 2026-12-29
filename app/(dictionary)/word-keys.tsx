import { useEffect, useState } from 'react';
import { isTaken } from '~/lib/platform';
import { SITE } from '~/lib/site';
import { isBookmark, toggleBookmark } from './bookmarks';
import { hrefOf, isSection, type DictionaryChunk } from './format';
import { markdown } from './plain-text';
import { readHeadword } from './read-headword';
import { drawWord } from './word-picture';

/** Milliseconds that the page says what a key did. */
const SHOWN = 2000;

/** The name of a headword in quotation marks, with a capital as in the book. */
function quoted(id: string): string {
  const name = id.split('/')[0].replace(/_/g, ' ');
  return `“${name.charAt(0).toUpperCase()}${name.slice(1)}”`;
}

/**
 * Keys for the headword in view: C copies it as Markdown, Shift+C copies it as a picture, and
 * Shift+B bookmarks it or removes its bookmark.
 */
export function WordKeys({
  id,
  chunks,
  isThesaurus,
}: {
  id: string;
  chunks: ReadonlyArray<DictionaryChunk>;
  isThesaurus: boolean;
}) {
  const [message, setMessage] = useState({ text: '', isShown: false });

  useEffect(() => {
    async function copy(isPicture: boolean): Promise<string> {
      const text = readHeadword(id, chunks, isThesaurus);
      // Safari lets a page copy only right after a key, so the clipboard waits for the content.
      const type = isPicture ? 'image/png' : 'text/plain';
      const content = isPicture
        ? text.then(drawWord)
        : text.then((text) => markdown(text, `${SITE}/${hrefOf(id)}`));
      await navigator.clipboard.write([new ClipboardItem({ [type]: content })]);
      return `Copied ${quoted(id)} as ${isPicture ? 'a picture' : 'Markdown'}`;
    }
    function switchBookmark(): string {
      toggleBookmark(id);
      return isBookmark(id)
        ? `Bookmarked ${quoted(id)}`
        : `Removed ${quoted(id)} from your bookmarks`;
    }
    async function press(event: KeyboardEvent) {
      const { key, shiftKey, altKey, metaKey, ctrlKey, repeat } = event;
      const letter = key.toLowerCase();
      if ((letter !== 'c' && !(letter === 'b' && shiftKey)) || altKey || metaKey || ctrlKey) return;
      if (repeat || !id || isSection(id) || isTaken(event)) return;
      const text = letter === 'b' ? switchBookmark() : await copy(shiftKey);
      setMessage({ text, isShown: true });
    }
    const onKeyDown = (event: KeyboardEvent) => void press(event);
    addEventListener('keydown', onKeyDown);
    return () => removeEventListener('keydown', onKeyDown);
  }, [id, chunks, isThesaurus]);

  useEffect(() => {
    if (!message.isShown) return;
    const timer = setTimeout(() => setMessage({ ...message, isShown: false }), SHOWN);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <output
      data-shown={message.isShown || undefined}
      className="invisible fixed bottom-4 left-1/2 z-2 -translate-x-1/2 rounded bg-background px-2 py-1.5 font-sans text-xs font-medium text-foreground scheme-dark opacity-0 transition-[opacity,translate,visibility] duration-200 ease-out data-shown:visible data-shown:translate-y-0 data-shown:opacity-100 motion-safe:translate-y-2 dark:scheme-light"
    >
      {message.text}
    </output>
  );
}
