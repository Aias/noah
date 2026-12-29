import './text-search.css';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { abbreviateSpeech } from '~/lib/part-of-speech';
import { isPhone } from '~/lib/platform';
import type { FoundText } from '~/lib/text-index';
import type { FoundHeadword } from '~/lib/types';
import { isIn, type Part } from './entry-parts';
import { excerptOf } from './excerpt';
import { hrefOf, type DictionaryChunk } from './format';
import { showFound, type FoundMatch } from './found-marks';
import { readHeadword } from './read-headword';
import { SearchField, type SearchFieldHandle } from './search-field';
import { Icon } from './svg-icon';
import { Letters, MissingWords, Parts } from './text-search-filters';
import { searchText } from './words';

/** Milliseconds without typing before the texts of the first results load. */
const REST = 100;
/** How many results are complete when they appear. The others load when they come near the view. */
const FIRST_RESULTS = 14;
/** The most milliseconds that the list waits for them on a slow connection. */
const LONGEST_WAIT = 700;

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

type Chunks = ReadonlyArray<DictionaryChunk>;

interface Result extends FoundHeadword {
  text?: string;
}

/** A headword and the part of its entry that fits best what the reader looks for. */
function ResultRow({
  result,
  found,
  part,
  chunks,
}: {
  result: Result;
  found?: FoundText;
  part?: Part;
  chunks: Chunks;
}) {
  const { slug, key, partOfSpeech } = result;
  const row = useRef<HTMLParagraphElement>(null);
  const [text, setText] = useState(result.text);

  useEffect(() => {
    if (text !== undefined || !row.current) return;
    const watching = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        watching.disconnect();
        void readHeadword(slug, chunks).then(setText);
      },
      { rootMargin: '50% 0%' }
    );
    watching.observe(row.current);
    return () => watching.disconnect();
  }, [slug, chunks, text]);

  return (
    <p ref={row} aria-busy={text === undefined}>
      <b>{key}</b> <i>{abbreviateSpeech(partOfSpeech)}</i>{' '}
      {text !== undefined && found && (
        <span
          dangerouslySetInnerHTML={{ __html: excerptOf(text, result, found.sought, part).html }}
        />
      )}
    </p>
  );
}

/** A panel over the page that finds the entries that contain some words, and marks the words on the page. */
export function TextSearch({
  start,
  sought,
  chunks,
  onOpen,
  onClose,
}: {
  /** The text to look for at first. */
  start: string;
  /** Remembers what the reader looked for last. */
  sought: RefObject<string>;
  chunks: Chunks;
  onOpen: (isThesaurus: boolean, match?: FoundMatch) => void;
  onClose: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const field = useRef<SearchFieldHandle>(null);
  const [found, setFound] = useState<FoundText>();
  const [part, setPart] = useState<Part>();
  const [letter, setLetter] = useState<string>();
  /** The number of the result that a phone shows in place of the list. */
  const [opened, setOpened] = useState<number>();

  // On a phone the keyboard covers a part of the window.
  useEffect(() => {
    const { visualViewport } = window;
    if (!visualViewport) return;
    const stopped = new AbortController();
    const fit = () => {
      const { offsetTop, height } = visualViewport;
      panel.current?.style.setProperty('--view-top', `${offsetTop}px`);
      panel.current?.style.setProperty('--view-height', `${height}px`);
    };
    fit();
    for (const change of ['resize', 'scroll'])
      visualViewport.addEventListener(change, fit, { signal: stopped.signal });
    return () => stopped.abort();
  }, []);

  async function search(text: string): Promise<Result[]> {
    sought.current = text;
    const found = await searchText(text);
    await wait(REST);
    if (sought.current !== text) return [];
    const { headwords } = found;
    const texts = await Promise.race([
      Promise.all(headwords.slice(0, FIRST_RESULTS).map(({ slug }) => readHeadword(slug, chunks))),
      wait(LONGEST_WAIT).then((): string[] => []),
    ]);
    if (sought.current === text) {
      setFound(text.trim() ? found : undefined);
      setPart(undefined);
      setLetter(undefined);
      showFound(found.sought);
    }
    return headwords.map((headword, i) => ({ ...headword, text: texts[i] }));
  }

  const isListed = (result: Result) => isIn(part)(result) && (!letter || result.letter === letter);
  const listed = found?.headwords.filter(isListed) ?? [];

  async function open(id: string, isThesaurus: boolean, index: number) {
    const headword = listed.find(({ slug }) => slug === id);
    if (!headword || !found) return;
    const { sought } = found;
    const { meaning, match } = excerptOf(await readHeadword(id, chunks), headword, sought, part);
    const [slug, number = '1'] = id.split('/');
    onOpen(isThesaurus, match === undefined ? undefined : { sought, match });
    location.assign(hrefOf(Number(meaning) > 1 ? `${slug}/${number}/${meaning}` : id));
    if (!isPhone()) return;
    setOpened(index);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  function step(by: number) {
    const next = (opened ?? 0) + by;
    field.current?.select(next);
    void open(listed[next].slug, false, next);
  }

  return (
    <search
      ref={panel}
      className="text-search sm:panel"
      data-opened={opened !== undefined || undefined}
      // Leaves the focus on the field, so that the arrow keys still move through the results.
      onMouseDown={(event) => {
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
      }}
      onFocus={({ target }) => target instanceof HTMLInputElement && setOpened(undefined)}
      onTouchMove={() =>
        document.activeElement instanceof HTMLElement && document.activeElement.blur()
      }
      onKeyDown={({ key }) => key === 'Escape' && onClose()}
    >
      <SearchField
        label="Search full text"
        fieldClassName="max-sm:panel"
        start={start}
        handle={field}
        search={search}
        filter={isListed}
        aside={
          <>
            {opened !== undefined && (
              <>
                <output>
                  {(opened + 1).toLocaleString('en')} of {listed.length.toLocaleString('en')}
                </output>
                <button type="button" disabled={!opened} onClick={() => step(-1)}>
                  <Icon label="Previous result">
                    <path d="m4 10 4-4 4 4" />
                  </Icon>
                </button>
                <button
                  type="button"
                  disabled={opened + 1 >= listed.length}
                  onClick={() => step(1)}
                >
                  <Icon label="Next result">
                    <path d="m4 6 4 4 4-4" />
                  </Icon>
                </button>
              </>
            )}
            <button type="button" onClick={onClose}>
              <Icon label="Close">
                <path d="m4 4 8 8M12 4l-8 8" />
              </Icon>
            </button>
          </>
        }
        below={
          found && (
            <>
              <MissingWords found={found} onChoose={(word) => field.current?.find(word)} />
              {found.headwords.length > 0 && !(found.missing && found.similar.length > 0) && (
                <>
                  <Parts
                    headwords={found.headwords}
                    chosen={part}
                    onChoose={(part) => {
                      setPart(part);
                      field.current?.select(0);
                    }}
                  />
                  <Letters
                    headwords={found.headwords}
                    part={part}
                    chosen={letter}
                    onChoose={(chosen) => {
                      setLetter(chosen === letter ? undefined : chosen);
                      field.current?.select(0);
                    }}
                  />
                </>
              )}
            </>
          )
        }
        onOpen={(id, isThesaurus, index) => void open(id, isThesaurus, index)}
      >
        {(result) => <ResultRow result={result} found={found} part={part} chunks={chunks} />}
      </SearchField>
    </search>
  );
}
