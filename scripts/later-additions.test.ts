import { expect, test } from 'bun:test';
import type { DictionaryEntry } from '../app/lib/types';
import { markLaterAdditions } from './later-additions';

function entry(): DictionaryEntry {
  return {
    key: 'Journalist',
    slug: 'journalist',
    homographs: [
      {
        headword: 'Jour′nal-ist',
        alternateHeadwords: [],
        pronunciation: null,
        partOfSpeech: null,
        header: [
          { kind: 'headword', text: 'journalist' },
          { kind: 'headword', text: 'Jour′nal-ist' },
        ],
        content: [
          {
            kind: 'sense',
            number: '1.',
            content: [
              { kind: 'definition', html: 'One who keeps a <i>journal</i>. Mickle. a diarist.' },
              { kind: 'quotation', html: 'The journal of the day.', authors: ['Addison.'] },
            ],
          },
        ],
      },
    ],
  };
}

const span = (text: string, owner: string) => ({ scope: 'span' as const, text, owner });

test('marks registered spans across markup, labels and plain-text fields', () => {
  const marked = entry();
  markLaterAdditions(marked, [
    span('2. a diarist.', '/homographs/0/content/0'),
    span('journalist', '/homographs/0/header/0'),
    span('journal. Mickle', '/homographs/0/content/0/content/0'),
    span('The journal of the day. Addison.', '/homographs/0/content/0'),
  ]);
  const [homograph] = marked.homographs;
  const sense = homograph.content[0];
  if (sense.kind !== 'sense') throw new Error('Expected a sense');
  const [definition, quotation] = sense.content;
  expect('html' in definition && definition.html).toBe(
    'One who keeps a <i><span class="later" title="Added after 1913">journal</span></i><span class="later" title="Added after 1913">. Mickle</span>. <span class="later" title="Added after 1913">a diarist</span>.'
  );
  expect(quotation.kind === 'quotation' && quotation.later).toBe(true);
  expect(homograph.header.map((part) => 'text' in part && part.later)).toEqual([true, undefined]);
});

test('leaves a span unmarked when its owner repeats the words more often than the register', () => {
  const marked = entry();
  markLaterAdditions(marked, [span('journal', '/homographs/0/content/0')]);
  expect(JSON.stringify(marked)).not.toContain('later');
});
