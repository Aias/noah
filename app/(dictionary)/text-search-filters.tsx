import type { CSSProperties } from 'react';
import type { FoundText } from '~/lib/text-index';
import type { FoundHeadword } from '~/lib/types';
import { isIn, PARTS, type Part } from './entry-parts';
import { ALPHABET } from './format';

const PART_NAMES: Record<Part, string> = {
  definition: 'Definitions',
  etymology: 'Etymologies',
  quotation: 'Quotations',
};

/** Says that no entry contains what was typed, and offers other words. */
export function MissingWords({
  found: { missing, common, shown, similar },
  onChoose,
}: {
  found: FoundText;
  onChoose: (word: string) => void;
}) {
  if (!missing && !common && !similar.length) return null;
  return (
    <p className="missing-words">
      {missing && <span>No entry contains “{missing.replace(/["“”]/g, '')}”.</span>}
      {common && <span>Too many entries contain “{common}”.</span>}
      {missing && shown && !similar.length && (
        <span>
          Showing <strong>{shown}</strong>.
        </span>
      )}
      {similar.length > 0 && (
        <span>
          Similar spelling:{' '}
          {similar.map(({ word, total }) => (
            <button
              key={word}
              type="button"
              aria-pressed={word === shown}
              onClick={() => onChoose(word)}
            >
              {word} <small>{total.toLocaleString('en')}</small>
            </button>
          ))}
        </span>
      )}
    </p>
  );
}

/** Narrows the results to those with the words in one part of the entry. */
export function Parts({
  headwords,
  chosen,
  onChoose,
}: {
  headwords: ReadonlyArray<FoundHeadword>;
  chosen?: Part;
  onChoose: (part?: Part) => void;
}) {
  return (
    <div role="group" aria-label="Parts of the entry" className="parts" data-part={chosen}>
      {[undefined, ...PARTS].map((part) => {
        const total = headwords.filter(isIn(part)).length;
        return (
          <button
            key={part ?? 'all'}
            type="button"
            disabled={!total && part !== chosen}
            aria-pressed={part === chosen}
            onClick={() => onChoose(part)}
          >
            {part ? PART_NAMES[part] : 'All'} <small>{total.toLocaleString('en')}</small>
          </button>
        );
      })}
    </div>
  );
}

/** Shows how many results each letter has, and narrows them to those of one letter. */
export function Letters({
  headwords,
  part,
  chosen,
  onChoose,
}: {
  headwords: ReadonlyArray<FoundHeadword>;
  part?: Part;
  chosen?: string;
  onChoose: (letter: string) => void;
}) {
  const byLetter = Map.groupBy(headwords, ({ letter }) => letter);
  const most = Math.max(...Array.from(byLetter.values(), ({ length }) => length));
  return (
    <div role="group" aria-label="Letters" className="letters" data-part={part}>
      {ALPHABET.map((letter) => {
        const all = byLetter.get(letter) ?? [];
        const total = all.filter(isIn(part)).length;
        const style: CSSProperties & Record<'--all' | '--part', number> = {
          '--all': all.length / most,
          '--part': total / most,
        };
        return (
          <button
            key={letter}
            type="button"
            disabled={!total && letter !== chosen}
            aria-pressed={letter === chosen}
            aria-label={`${letter.toUpperCase()}, ${total}`}
            onClick={() => onChoose(letter)}
          >
            <span style={style} />
            {letter.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
