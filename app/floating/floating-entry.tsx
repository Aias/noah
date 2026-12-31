'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AbbreviationTooltip } from '~/(dictionary)/abbreviation-tooltip';
import {
  chunkFor,
  GALLERY,
  hrefOf,
  wordPagesFile,
  type DictionaryChunk,
} from '~/(dictionary)/format';
import { useChunks } from '~/(dictionary)/purist';
import { Icon } from '~/(dictionary)/svg-icon';
import { WordSearch } from '~/(dictionary)/word-search';
import { linkWords, openWord } from '~/(dictionary)/words';
import { isSearchShortcut } from '~/lib/platform';
import type { WordPage } from '~/lib/types';

const readId = () => decodeURIComponent(location.hash.slice(1));

/** Reads an entry, with its etymologies last, and its pictures beside the text unless they are long. */
async function readEntry(id: string, chunks: ReadonlyArray<DictionaryChunk>): Promise<string> {
  const [slug] = id.split('/');
  if (!slug) return '';
  const response = await fetch(`/text/${wordPagesFile(chunks[chunkFor(slug, chunks)])}`);
  // A newer version of the website has other files.
  if (response.status === 404) location.reload();
  if (!response.ok) throw new Error(`${slug} did not load`);
  const pages: Record<string, WordPage | undefined> = await response.json();
  const html = pages[slug]?.html.replaceAll('href="/#', 'href="#') ?? '';
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  for (const link of body.querySelectorAll(`a[href^="${hrefOf(GALLERY)}/"]`))
    link.replaceWith(...link.childNodes);
  for (const etymology of body.querySelectorAll('.homograph > .etymology'))
    etymology.parentElement?.append(etymology);
  for (const figure of body.querySelectorAll('figure')) {
    const picture = figure.querySelector('img');
    const isWide =
      Number(picture?.getAttribute('width')) > 2 * Number(picture?.getAttribute('height'));
    figure.classList.toggle('wide', isWide);
    const text = figure.previousElementSibling;
    if (!isWide && text?.matches('.definition')) text.before(figure);
  }
  return body.innerHTML;
}

/** Scrolls to the headword or the meaning at an address such as "bottom/1/8". */
function scrollToPlace(article: HTMLElement, id: string): void {
  const [, number = '1', meaning] = id.split('/');
  const homograph = article.querySelectorAll('.homograph')[Number(number) - 1];
  const numbers = Array.from(homograph?.querySelectorAll('.number') ?? []);
  const sense = numbers.find(({ textContent }) => textContent.replace(/\.$/, '') === meaning);
  (sense ?? homograph?.querySelector('.header'))?.scrollIntoView();
}

/** One word at a time, for the window that floats over the reader's other windows. */
export function FloatingEntry({ chunks: all }: { chunks: ReadonlyArray<DictionaryChunk> }) {
  const chunks = useChunks(all);
  const article = useRef<HTMLElement>(null);
  const [html, setHtml] = useState('');
  /** The words shown so far and the place in view, since a browser does not go back in a floating window. */
  const [{ trail, place }, setVisits] = useState<{ trail: string[]; place: number }>({
    trail: [],
    place: -1,
  });
  /** A new key empties the search field. */
  const [searchKey, setSearchKey] = useState(0);

  useEffect(() => {
    if (!chunks) return;
    async function show(chunks: ReadonlyArray<DictionaryChunk>) {
      const id = readId();
      const entry = await readEntry(id, chunks);
      if (id !== readId()) return;
      flushSync(() => {
        setHtml(entry);
        setVisits((visits) => {
          if (visits.trail[visits.place] === id) return visits;
          const place = visits.place + 1;
          return { trail: [...visits.trail.slice(0, place), id], place };
        });
      });
      if (article.current) scrollToPlace(article.current, id);
    }
    const onHashChange = () => void show(chunks);
    onHashChange();
    addEventListener('hashchange', onHashChange);
    return () => removeEventListener('hashchange', onHashChange);
  }, [chunks]);

  useEffect(() => (article.current ? linkWords(article.current) : undefined), []);

  useEffect(() => {
    /** Starts a search with any letter, or with the shortcuts of the dictionary. */
    function search(event: KeyboardEvent) {
      const { key, metaKey, ctrlKey, altKey } = event;
      const isPlain = !metaKey && !ctrlKey && !altKey;
      const isShortcut = isSearchShortcut(event) || (isPlain && key === '/');
      if (isShortcut) event.preventDefault();
      if (isShortcut || (isPlain && /^\p{L}$/u.test(key))) document.querySelector('input')?.focus();
    }
    addEventListener('keydown', search);
    focus();
    return () => removeEventListener('keydown', search);
  }, []);

  function visit(place: number) {
    setVisits({ trail, place });
    location.assign(hrefOf(trail[place]));
  }

  return (
    <div className="floating">
      <header onKeyDown={({ key }) => key === 'Escape' && setSearchKey(searchKey + 1)}>
        <WordSearch
          key={searchKey}
          onOpen={(slug) => {
            setSearchKey(searchKey + 1);
            location.assign(hrefOf(slug));
          }}
        />
        <button type="button" disabled={place < 1} onClick={() => visit(place - 1)}>
          <Icon label="Back">
            <path d="m9.5 4-4 4 4 4" />
          </Icon>
        </button>
        <button
          type="button"
          disabled={place === trail.length - 1}
          onClick={() => visit(place + 1)}
        >
          <Icon label="Forward">
            <path d="m6.5 4 4 4-4 4" />
          </Icon>
        </button>
      </header>
      <article
        ref={article}
        dangerouslySetInnerHTML={{ __html: html }}
        onClick={(event) => {
          const link = event.target instanceof Element ? event.target.closest('a') : null;
          // The guide and the roots open beside their links, and have no place of their own here.
          if (link && !/^#[^/]/.test(link.getAttribute('href') ?? '')) event.preventDefault();
          void openWord(event);
        }}
      />
      <AbbreviationTooltip />
    </div>
  );
}
