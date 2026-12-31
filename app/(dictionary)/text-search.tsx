import './text-search.css';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { abbreviateSpeech } from '~/lib/part-of-speech';
import { isPhone } from '~/lib/platform';
import { isExact, type FoundText } from '~/lib/text-index';
import type { FoundHeadword } from '~/lib/types';
import { hasDefinition, isIn, type Part } from './entry-parts';
import { excerptOf, excerptOfDefinition, type Excerpt } from './excerpt';
import { escapeHtml, hrefOf, type DictionaryChunk } from './format';
import { showFound, type FoundMatch } from './found-marks';
import { readHeadword } from './read-headword';
import { SearchField, type SearchFieldHandle } from './search-field';
import { Icon } from './svg-icon';
import { Letters, MissingWords, Parts } from './text-search-filters';
import { findEntries, searchMeanings, searchText } from './words';

/** Milliseconds without typing before the texts of the first results load. */
const REST = 100;
/** About how many results fill the panel. They are complete when they appear, and the others load when they come near the view. If there are fewer, the nearest meanings follow them. */
const FIRST_RESULTS = 14;
/** The most milliseconds that the list waits for them on a slow connection. */
const LONGEST_WAIT = 700;

/** Milliseconds more without typing before the search for the nearest meanings, which goes to the server. */
const LONG_REST = 300;
/** The most headwords to list by their meaning. */
const NEAREST = 10;

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

type Chunks = ReadonlyArray<DictionaryChunk>;

interface Result extends FoundHeadword {
  text?: string;
  /** The search that found it. */
  found: FoundText;
  /** Its definition that is near in meaning to the search, if that is why it is listed. */
  near?: string;
  /** Whether that definition fits the search, if this is known. */
  fits?: boolean;
}

/** What a result shows of the text of its headword. */
function shownOf(result: Result, text: string, part?: Part): Excerpt {
  return result.near === undefined
    ? excerptOf(text, result, result.found.sought, part)
    : excerptOfDefinition(text, result.near);
}

/** Whether the panel offers other words in place of the parts and letters that narrow the results. */
const offersOthers = ({ missing, similar }: FoundText) => !!missing && similar.length > 0;

/** A headword and the part of its entry that fits best what the reader looks for. */
function ResultRow({ result, part, chunks }: { result: Result; part?: Part; chunks: Chunks }) {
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

  const speech = abbreviateSpeech(partOfSpeech);
  const shown = text === undefined ? '' : shownOf(result, text, part).html;
  /** The definition of a word form does, as "imp. of Wake" does. */
  const opensWithSpeech = shown.replace(/<[^>]*>/g, '').startsWith(escapeHtml(speech));

  return (
    <p ref={row} aria-busy={text === undefined}>
      <b>{key}</b> {!opensWithSpeech && <i>{speech}</i>}{' '}
      <span dangerouslySetInnerHTML={{ __html: shown }} />
    </p>
  );
}

/** A panel over the page that finds the entries that contain some words, and marks the words on the page. */
export function TextSearch({
  start,
  sought,
  field,
  chunks,
  onOpen,
  onClose,
}: {
  /** What the field contains at first. */
  start: string;
  /** What the reader looks for, or looked for last. */
  sought: RefObject<string>;
  field: RefObject<SearchFieldHandle | null>;
  chunks: Chunks;
  onOpen: (isThesaurus: boolean, match?: FoundMatch) => void;
  onClose: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const [found, setFound] = useState<FoundText>();
  const [nearest, setNearest] = useState<Result[]>([]);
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

  // Looks for the same text again when the reader changes the edition.
  useEffect(() => field.current?.find(sought.current), [chunks]);

  async function search(text: string): Promise<Result[]> {
    sought.current = text;
    setNearest([]);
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
      showFound(found.sought);
      const isQuoted = found.sought.stems.some(isExact);
      if (text.trim() && headwords.length < FIRST_RESULTS && !found.shown && !isQuoted)
        // The other results are enough if the server doesn't answer.
        void findNearest(text, found).catch(() => undefined);
    }
    return headwords.map((headword, i) => ({ ...headword, text: texts[i], found }));
  }

  /** Lists the headwords nearest in meaning below the entries that contain the words. */
  async function findNearest(text: string, found: FoundText) {
    await wait(LONG_REST);
    if (sought.current !== text) return;
    const entries = new Set(found.headwords.map(({ slug }) => slug.split('/')[0]));
    const others = (await searchMeanings(text, NEAREST + entries.size))
      .filter(({ id }) => !entries.has(id.split('/')[0]))
      .slice(0, NEAREST);
    const [texts, known] = await Promise.all([
      Promise.all(others.map(({ id }) => readHeadword(id, chunks))),
      findEntries(others.map(({ id }) => id.split('/')[0])),
    ]);
    const names = new Map(known.map(({ slug, key }) => [slug, key]));
    if (sought.current !== text) return;
    setNearest(
      others
        .map(({ id, word, partOfSpeech, definition, fits }, i) => ({
          slug: id,
          key: names.get(id.split('/')[0]) ?? word,
          partOfSpeech: partOfSpeech ?? '',
          letter: '',
          isOwn: false,
          parts: 0,
          text: texts[i],
          found,
          near: definition,
          fits,
        }))
        // The server also finds the later additions, which the reader may have hidden.
        .filter(({ text, near }) => hasDefinition(text, near))
    );
  }

  /** The part and the letter that the results of a search are narrowed to. */
  const narrowedTo = (found: FoundText) => (offersOthers(found) ? {} : { part, letter });

  function isListed(result: Result): boolean {
    const { part, letter } = narrowedTo(result.found);
    return isIn(part)(result) && (!letter || result.letter === letter);
  }

  const listed = [
    ...(found?.headwords.map((headword): Result => ({ ...headword, found })) ?? []),
    ...nearest,
  ].filter(isListed);

  async function open(result: Result, isThesaurus: boolean, index: number) {
    const { slug: id, found } = result;
    const { part } = narrowedTo(found);
    const { meaning, match } = shownOf(result, await readHeadword(id, chunks), part);
    const [slug, number = '1'] = id.split('/');
    onOpen(isThesaurus, match);
    location.assign(hrefOf(Number(meaning) > 1 ? `${slug}/${number}/${meaning}` : id));
    if (!isPhone()) return;
    setOpened(index);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  function step(by: number) {
    const next = (opened ?? 0) + by;
    field.current?.select(next);
    void open(listed[next], false, next);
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
        also={nearest}
        heading={({ near, fits }) => {
          if (near === undefined) return undefined;
          return fits === false ? 'Nearest in meaning, but none is close' : 'Nearest in meaning';
        }}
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
          found &&
          found.headwords.length > 0 &&
          !offersOthers(found) && (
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
          )
        }
        note={
          found && <MissingWords found={found} onChoose={(word) => field.current?.find(word)} />
        }
        onOpen={(result, isThesaurus, index) => void open(result, isThesaurus, index)}
      >
        {(result) => (
          <ResultRow result={result} part={narrowedTo(result.found).part} chunks={chunks} />
        )}
      </SearchField>
    </search>
  );
}
