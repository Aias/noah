import { expect, test } from 'bun:test';
import type { DictionaryEntry } from '../app/lib/types';
import { markLaterAdditions, printedEntry, type Occurrence } from './later-additions';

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
          { kind: 'partOfSpeech', text: 'proper noun' },
        ],
        content: [
          {
            kind: 'sense',
            number: '1.',
            content: [
              { kind: 'definition', html: 'One who keeps a <i>journal</i>. Mickle. a diarist.' },
              {
                kind: 'quotation',
                html: 'The journal of the day.',
                authors: ['Addison.', 'Beau. & Fl. (Philaster).'],
              },
            ],
          },
        ],
      },
    ],
  };
}

const span = (text: string, owner: string, occurrence?: Occurrence) => ({
  scope: 'span' as const,
  text,
  owner,
  ...(occurrence && { occurrence }),
});
const definitionPath = '/homographs/0/content/0/content/0';

test('marks exact fragments across markup, sense numbers and plain-text fields', () => {
  const marked = entry();
  const unmarked = markLaterAdditions(marked, [
    span('1.', '/homographs/0/content/0/number'),
    span('a diarist', definitionPath),
    span('journalist', '/homographs/0/header/0'),
    span('proper ', '/homographs/0/header/2'),
    span('journal. Mickle', definitionPath),
    span('Addison.', '/homographs/0/content/0/content/1/authors/0'),
    span(' (Philaster)', '/homographs/0/content/0/content/1/authors/1'),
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
  expect(quotation.kind === 'quotation' && quotation.authorsHtml).toEqual({
    0: '<span class="later" title="Added after 1913">Addison.</span>',
    1: 'Beau. &amp; Fl.<span class="later" title="Added after 1913"> (Philaster)</span>.',
  });
  expect(homograph.header).toEqual([
    {
      kind: 'headword',
      text: 'journalist',
      html: '<span class="later" title="Added after 1913">journalist</span>',
    },
    { kind: 'headword', text: 'Jour′nal-ist' },
    {
      kind: 'partOfSpeech',
      text: 'proper noun',
      html: '<span class="later" title="Added after 1913">proper </span>noun',
    },
  ]);
});

test('places a repeated fragment by its context, or by its index while the count holds', () => {
  const marked = entry();
  const unmarked = markLaterAdditions(marked, [
    span('a ', definitionPath, { index: 1, count: 2, before: 'Mickle. ', after: 'diarist' }),
    span('s', definitionPath, { index: 0, count: 2, before: 'x', after: 'y' }),
  ]);
  const sense = marked.homographs[0].content[0];
  expect(unmarked).toEqual([]);
  expect(sense.kind === 'sense' && 'html' in sense.content[0] && sense.content[0].html).toBe(
    'One who keep<span class="later" title="Added after 1913">s</span> a <i>journal</i>. Mickle. <span class="later" title="Added after 1913">a </span>diarist.'
  );
});

test('returns the spans it cannot place instead of marking a guess', () => {
  const marked = entry();
  const rows = [
    span('journal', '/homographs/0/content/0'),
    span('ism', '/homographs/0/header/1'),
    span('a ', definitionPath),
    span('a ', definitionPath, { index: 0, count: 3, before: 'x', after: 'y' }),
  ];
  expect(markLaterAdditions(marked, rows)).toEqual(rows);
  expect(JSON.stringify(marked)).not.toContain('later');
});

test('leaves what the book printed when the later additions are taken out', () => {
  const marked = entry();
  markLaterAdditions(marked, [
    span('journalist', '/homographs/0/header/0'),
    span('proper ', '/homographs/0/header/2'),
    span(' a diarist.', definitionPath),
    span('The journal of the day.', '/homographs/0/content/0/content/1'),
  ]);
  const { entry: printed } = printedEntry(marked) ?? {};
  expect(printed?.homographs).toMatchObject([
    {
      headword: 'Jour′nal-ist',
      partOfSpeech: 'noun',
      content: [
        {
          kind: 'sense',
          content: [{ html: 'One who keeps a <i>journal</i>. Mickle.' }],
        },
      ],
    },
  ]);
  expect(printedEntry({ ...marked, later: true })).toBeUndefined();
});

test('files an entry under its printed spelling when its key is a later one', () => {
  const adipsia = entry();
  adipsia.key = 'Adipsia';
  adipsia.homographs[0].header = [
    { kind: 'headword', text: 'A-dip′si-a' },
    { kind: 'headword', text: 'A-dip′sy' },
  ];
  markLaterAdditions(adipsia, [span('A-dip′si-a', '/homographs/0/header/0')]);
  const { entry: printed, isLater } = printedEntry(adipsia) ?? {};
  expect(printed?.key).toBe('Adipsy');
  expect(['adipsia', 'adipsy'].map((name) => isLater?.(name))).toEqual([true, false]);
});
