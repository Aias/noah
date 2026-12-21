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

test('marks registered spans across markup, sense numbers and plain-text fields', () => {
  const marked = entry();
  const unmarked = markLaterAdditions(marked, [
    span('1.', '/homographs/0/content/0/number'),
    span('a diarist.', '/homographs/0/content/0'),
    span('journalist', '/homographs/0/header/0'),
    span('journal. Mickle', '/homographs/0/content/0/content/0'),
    span('The journal of the day. Addison.', '/homographs/0/content/0'),
  ]);
  const [homograph] = marked.homographs;
  const sense = homograph.content[0];
  if (sense.kind !== 'sense') throw new Error('Expected a sense');
  const [definition, quotation] = sense.content;
  expect(unmarked).toEqual([]);
  expect(sense.numberLater).toBe(true);
  expect('html' in definition && definition.html).toBe(
    'One who keeps a <i><span class="later" title="Added after 1913">journal</span></i><span class="later" title="Added after 1913">. Mickle</span>. <span class="later" title="Added after 1913">a diarist</span>.'
  );
  expect(quotation.kind === 'quotation' && quotation.later).toBe(true);
  expect(homograph.header.map((part) => 'text' in part && part.later)).toEqual([true, undefined]);
});

test('returns the spans it cannot place instead of marking a guess', () => {
  const marked = entry();
  const rows = [
    span('journal', '/homographs/0/content/0'),
    span('2.', '/homographs/0/content/0'),
    span('ist', '/homographs/0/header/1'),
  ];
  expect(markLaterAdditions(marked, rows)).toEqual(rows);
  expect(JSON.stringify(marked)).not.toContain('later');
});
