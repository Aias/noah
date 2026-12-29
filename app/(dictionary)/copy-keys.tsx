import { useEffect, useState } from 'react';
import { SITE } from '~/lib/site';
import { chunkFor, ENTRY, hrefOf, isSection, type DictionaryChunk } from './format';
import { markdown } from './plain-text';
import { drawWord } from './word-picture';

/** Milliseconds that the page says what was copied. */
const SHOWN = 2000;

/** Copies the headword in view: C as Markdown, and Shift+C as a picture. */
export function CopyKeys({
  id,
  chunks,
  isThesaurus,
}: {
  id: string;
  chunks: ReadonlyArray<DictionaryChunk>;
  isThesaurus: boolean;
}) {
  const [copied, setCopied] = useState('');

  useEffect(() => {
    async function readHeadword(): Promise<string> {
      const [slug, number = '1'] = id.split('/');
      const chunk = chunks[chunkFor(slug, chunks)];
      const response = await fetch(`/text/${(isThesaurus ? chunk.thesaurus : chunk).file}`);
      const texts = (await response.text()).split(ENTRY);
      return texts[texts.indexOf(slug) + 1].split('\n')[Number(number) - 1];
    }
    async function copy(event: KeyboardEvent) {
      const { key, shiftKey, altKey, metaKey, ctrlKey, repeat } = event;
      if (key.toLowerCase() !== 'c' || altKey || metaKey || ctrlKey || repeat) return;
      if (!id || isSection(id) || document.querySelector('dialog[open]')) return;
      const text = readHeadword();
      // Safari lets a page copy only right after a key, so the clipboard waits for the content.
      const type = shiftKey ? 'image/png' : 'text/plain';
      const content = shiftKey
        ? text.then(drawWord)
        : text.then((text) => markdown(text, `${SITE}/${hrefOf(id)}`));
      await navigator.clipboard.write([new ClipboardItem({ [type]: content })]);
      const [slug] = id.split('/');
      setCopied(`Copied “${slug.replace(/_/g, ' ')}” as ${shiftKey ? 'a picture' : 'Markdown'}`);
    }
    const onKeyDown = (event: KeyboardEvent) => void copy(event);
    addEventListener('keydown', onKeyDown);
    return () => removeEventListener('keydown', onKeyDown);
  }, [id, chunks, isThesaurus]);

  useEffect(() => {
    const timer = setTimeout(() => setCopied(''), SHOWN);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <output className="fixed bottom-4 left-1/2 z-2 -translate-x-1/2 rounded bg-background px-2 py-1.5 font-sans text-xs font-medium text-foreground scheme-dark empty:hidden dark:scheme-light">
      {copied}
    </output>
  );
}
