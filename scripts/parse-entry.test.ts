import { describe, expect, test } from 'bun:test';
import type { LexicalBlock } from '../app/lib/types.ts';
import { parseEntry } from './parse-entry';
import { content, entrySource, plain, text } from './test-fixtures';

describe('headwords and sections', () => {
  test('keeps display keys separate from URL slugs', () => {
    const entry = parseEntry(
      'A 1',
      '<h2 class="hw">A 1</h2><div class="def">A registry mark.</div>'
    );
    expect(entry.key).toBe('A 1');
    expect(entry.slug).toBe('a_1');
  });

  test('groups adjacent aliases with each pronunciation and part of speech', () => {
    const entry = parseEntry(
      'Example',
      '<div class="mhw"><h2 class="hw">First</h2><div class="pr">(first)</div><div class="pos">noun</div>, or <h2 class="hw">Second</h2><div class="pr">(second)</div><div class="pos">adjective</div></div><div class="def">Meaning.</div>'
    );
    expect(entry.homographs).toHaveLength(1);
    expect(entry.homographs[0].alternateHeadwords).toEqual(['Second']);
    expect(
      entry.homographs[0].header.map((part) => ('html' in part ? plain(part.html) : part.text))
    ).toEqual(['First', '(first)', 'noun', ', or', 'Second', '(second)', 'adjective']);
  });

  test('keeps usage marks, joined labels and base words on the header line', () => {
    const header = (html: string) =>
      parseEntry('Example', html).homographs[0].header.map((part) =>
        'html' in part ? plain(part.html) : part.text
      );
    expect(
      header(
        '<h2 class="hw">Example</h2>, <div class="mark">obs. </div><div class="pos">past participle </div>of <div class="er">Base</div>. <div class="def">Meaning.</div>'
      )
    ).toEqual(['Example', 'obs.', 'past participle', 'of Base.']);
    expect(
      header(
        '<h2 class="hw">Example</h2>, <div class="pos">adjective</div>, <div class="pos">comparative </div>of <div class="er">Base</div>. <div class="ety">[Origin.]</div>'
      )
    ).toEqual(['Example', 'adjective', ',', 'comparative', 'of Base.']);
    expect(
      header(
        '<h2 class="hw">Example</h2>, <div class="pos">plural noun </div>of Base. <div class="ety">[Origin.]</div>'
      )
    ).toEqual(['Example', 'plural noun', 'of Base.']);
    expect(
      header(
        '<h2 class="hw">First </h2><i class="it">or </i><h2 class="hw">Second</h2><div class="def">Meaning.</div>'
      )
    ).toEqual(['First', 'or', 'Second']);
  });

  test('finds the part of speech of a word form at the start of its definition', () => {
    const [homograph] = parseEntry(
      'Wook',
      '<h2>Wook</h2>, <div class="def">obs. <div class="pos">imperfect </div>of <div class="er">Wake</div>.</div>'
    ).homographs;
    expect(homograph.partOfSpeech).toBe('imperfect');
  });

  test('keeps header attributions before grammatical labels', () => {
    const entry = parseEntry(
      'Example',
      '<h2 class="hw">Example</h2><div class="au">Editor</div>, <div class="pos">noun</div><div class="def">Meaning.</div><div class="au">Writer</div>, <div class="pos">adjective</div>'
    );
    const homograph = entry.homographs[0];
    expect(homograph.partOfSpeech).toBe('noun');
    expect(homograph.header[1]).toEqual({ kind: 'inline', html: '<span class="au">Editor</span>' });
    expect(homograph.header[2]).toEqual({ kind: 'text', text: ',' });
    expect(homograph.header.at(-1)).toEqual({ kind: 'partOfSpeech', text: 'noun' });
    expect(text(homograph.content)).toBe('Meaning.Writer, adjective');
  });

  test('keeps connective text in a headword group with one header', () => {
    const entry = parseEntry(
      'Example',
      '<div class="mhw"><h2 class="hw">First</h2>, <div class="pos">noun </div>Also <h2 class="hw">Second</h2>, older <h2 class="hw">Third</h2>, etc. }</div><div class="def">Meaning.</div>'
    );
    expect(entry.homographs).toHaveLength(1);
    expect(entry.homographs[0].alternateHeadwords).toEqual(['Second', 'Third']);
    expect(text(entry.homographs[0].content)).toBe('Meaning.');
  });

  test.each([
    ['(sound), ', 'sound', '(sound)'],
    ['(-v<i>e</i>n); ', '-ven', '(-v<em>e</em>n)'],
    ['(277) ', null, null],
  ])('keeps an unwrapped header field before its grammar: %s', (field, pronunciation, html) => {
    const homograph = parseEntry(
      'Example',
      `<h2 class="hw">Example</h2>${field}<div class="pos">noun</div><div class="def">Meaning (?).</div>`
    ).homographs[0];
    expect(homograph.pronunciation).toBe(pronunciation);
    expect(homograph.partOfSpeech).toBe('noun');
    expect(homograph.header.find((part) => part.kind === 'pronunciation')?.html ?? null).toBe(html);
    if (field === '(277) ')
      expect(homograph.header).toContainEqual({ kind: 'text', text: '(277)' });
    expect(text(homograph.content)).toBe('Meaning (?).');
  });

  test('keeps singular-use qualifications with the plural header forms', () => {
    const entry = parseEntry(
      'Example',
      '<h2 class="hw">Example</h2>, <div class="pos">plural noun</div>, but often used as <i class="xex">sing</i>. with <div class="plu"><i>pl.</i> Examples.</div><div class="def">Meaning.</div>'
    );
    const homograph = entry.homographs[0];
    expect(homograph.partOfSpeech).toBe('plural noun');
    const qualification = homograph.header.at(-1);
    expect(qualification?.kind === 'inline' && plain(qualification.html)).toBe(
      ', but often used as sing. with pl. Examples.'
    );
    expect(text(homograph.content)).toBe('Meaning.');
  });

  test('splits repeated headwords after lexical content', () => {
    const entry = parseEntry(
      'Example',
      '<h2 class="hw">Example</h2><div class="pos">noun</div><div class="def">Noun meaning.</div><h2 class="hw">Example</h2><div class="pos">verb</div><div class="def">Verb meaning.</div>'
    );
    expect(entry.homographs.map((homograph) => homograph.partOfSpeech)).toEqual(['noun', 'verb']);
  });

  test('uses the lookup key for headwordless source records', () => {
    const entry = parseEntry(
      'Example',
      '<div class="pr">(test)</div><div class="pos">noun</div><div class="def">Meaning.</div>'
    );
    expect(entry.homographs[0].headword).toBe('Example');
    expect(entry.homographs[0].pronunciation).toBe('test');
    expect(entry.homographs[0].partOfSpeech).toBe('noun');
  });

  test('preserves secondary definitions, forms and outside quotation attribution', () => {
    const blocks = content(
      '<div class="def">Primary meaning.</div><div class="def2"><div class="pos">noun</div><div class="plu">pl. <div class="plw">Examples</div></div><div class="sn">1.</div><div class="def">Secondary meaning.</div><div class="q">Quotation.</div></div><div class="rj"><div class="au">Author.</div></div>'
    );
    const section = blocks[1];
    expect(section.kind).toBe('section');
    if (section.kind !== 'section') throw new Error('Missing secondary section');
    expect(section.content.map((block) => block.kind)).toEqual(['label', 'forms', 'sense']);
    const sense = section.content[2];
    if (sense.kind !== 'sense') throw new Error('Missing secondary sense');
    expect(sense.content.at(-1)).toEqual({
      kind: 'quotation',
      html: 'Quotation.',
      authors: ['Author.'],
    });
  });
});

describe('lexical presentation fidelity', () => {
  test('keeps pronunciation emphasis without changing plain lookup metadata', () => {
    const entry = parseEntry(
      'Example',
      '<h2 class="hw">Example</h2><div class="pr">(-m<i>e</i>nt)</div><div class="def">Meaning.</div>'
    );
    expect(entry.homographs[0].pronunciation).toBe('-ment');
    expect(entry.homographs[0].header[1]).toEqual({
      kind: 'pronunciation',
      html: '(-m<em>e</em>nt)',
    });
  });

  test('links sections of the guide to pronunciation, but not senses', () => {
    const { header } = parseEntry(
      'Picked',
      '<h2 class="hw">Picked</h2><div class="pr">(p&#x12D;kt; <i>often</i> p&#x12D;k&#x2032;&#x115;d, esp. in senses 1 &amp; 4; 74, 277)</div>'
    ).homographs[0];
    expect(header[1]).toEqual({
      kind: 'pronunciation',
      html: '(pĭkt; <em>often</em> pĭk′ĕd, esp. in senses 1 &amp; 4; <a href="/pronunciation#74">74</a>, <a href="/pronunciation#277">277</a>)',
    });
  });

  test('shows nothing for a missing pronunciation or Greek word and keeps a guide reference', () => {
    const entry = parseEntry(
      'Example',
      '<h2 class="hw">First</h2><div class="pr" data-missing></div>, <h2 class="hw">Example</h2><div class="pr" data-missing>(277)</div>, <div class="pos">noun</div>; <div class="plu">pl. <div class="plw">Examples</div><div class="pr" data-missing></div></div>. <div class="ety">[Thermo- + <div class="grk" data-missing></div>color.]</div><div class="def">Meaning.</div>'
    );
    expect(entry.homographs[0].pronunciation).toBeNull();
    expect(entry.homographs[0].header).toContainEqual({
      kind: 'pronunciation',
      html: '(<a href="/pronunciation#277">277</a>)',
    });
    expect(text(entry.homographs[0].content)).toBe('pl. Examples. [Thermo- + color.]Meaning.');
    expect(JSON.stringify(entry)).not.toContain('data-missing');
  });

  test('keeps foreign marks with their following headword, outside lookup metadata', () => {
    const entry = parseEntry(
      'Example',
      '‖<h2 class="hw">Example</h2><div class="def">First.</div> ‖<h2 class="hw">Other</h2><div class="def">Second.</div>'
    );
    expect(entry.homographs.map((homograph) => homograph.headword)).toEqual(['Example', 'Other']);
    expect(entry.homographs.map((homograph) => homograph.header[0])).toEqual([
      { kind: 'headword', text: '‖Example' },
      { kind: 'headword', text: '‖Other' },
    ]);
    expect(text(entry.homographs[0].content).trim()).toBe('First.');
  });

  test.each(['Abandon', 'Abandoned', 'Abase'])(
    'keeps concluding synonyms and usage outside the final sense in %s',
    (key) => {
      const blocks = parseEntry(key, entrySource(key)).homographs[0].content;
      expect(blocks.some((block) => block.kind === 'synonyms')).toBe(true);
      for (const block of blocks) {
        if (block.kind === 'sense')
          expect(
            block.content.some((child) => child.kind === 'synonyms' || child.kind === 'usage')
          ).toBe(false);
      }
    }
  );
});

test('keeps numbered grammatical labels in the header', () => {
  const homograph = parseEntry(
    'Example',
    '<h2 class="hw">Example</h2><div class="pr">(example)</div>, (1) <div class="pos">infinitive verb</div>, (2) <div class="pos">noun</div><div class="sn">1.</div><div class="def">To act.</div><div class="sn">2.</div><div class="def">An action.</div>'
  ).homographs[0];
  expect(homograph.header.slice(2)).toEqual([
    { kind: 'text', text: ', (1)' },
    { kind: 'partOfSpeech', text: 'infinitive verb' },
    { kind: 'text', text: ', (2)' },
    { kind: 'partOfSpeech', text: 'noun' },
  ]);
  expect(homograph.partOfSpeech).toBe('infinitive verb');
  expect(homograph.content.map((block) => block.kind)).toEqual(['sense', 'sense']);
});

test.each(['Inadvertency', 'Poseuse'])('%s keeps a header separator on its forms line', (key) => {
  const header = parseEntry(key, entrySource(key)).homographs[0].header;
  const formsIndex = header.findIndex((part) => part.kind === 'forms');
  const forms = header[formsIndex];
  if (forms.kind !== 'forms') throw new Error('Missing header forms');
  expect(plain(forms.html)).toMatch(/,$/);
  expect(header[formsIndex + 1].kind).toBe('headword');
});

test('identifies homographs, senses, and compounds by their printed path', () => {
  const entry = parseEntry(
    'Master',
    '<h2 class="hw">Mast′er</h2><div class="pos">noun</div><div class="def">A vessel.</div>' +
      '<h2 class="hw">Mas′ter</h2><div class="pos">noun</div><div class="sn">1.</div><div class="sd">(a)</div><div class="def">A ruler.</div>' +
      '<div class="sn">2.</div><div class="def">A teacher.</div><div class="sn">2.</div><div class="def">Misnumbered.</div>' +
      '<div class="cs"><div class="col"><b>Mas′ter touch</b></div>. <div class="sd">(a)</div> <div class="cd">A skill.</div></div>'
  );
  const ids = (content: ReadonlyArray<LexicalBlock>): Array<string | undefined> =>
    content.flatMap((block) =>
      block.kind === 'sense' || block.kind === 'compound'
        ? [block.id, ...ids(block.content)]
        : block.kind === 'section'
          ? ids(block.content)
          : []
    );
  expect(entry.homographs.map(({ id }) => id)).toEqual(['1', '2']);
  expect(ids(entry.homographs[1].content)).toEqual([
    '2-1',
    '2-1-a',
    '2-2',
    undefined,
    'master_touch',
    'master_touch-a',
  ]);
  expect(
    parseEntry(
      'Abate',
      '<h2 class="hw">Abate</h2><div class="sn">1.</div><div class="def">To lessen.</div>'
    ).homographs[0]
  ).toMatchObject({ id: undefined, content: [{ kind: 'sense', id: '1' }] });
});
