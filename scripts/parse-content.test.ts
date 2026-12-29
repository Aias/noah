import { describe, expect, test } from 'bun:test';
import { parseEntry } from './parse-entry';
import { preprocess } from './source-preprocessing';
import { content, entrySource, plain, text } from './test-fixtures';

function normalized(value: string): string {
  return value.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');
}

test('sets a figure first in the sense or compound it follows, unless a legend comes next, and leaves its caption out of the text', () => {
  const figure = (width: number) =>
    `<figure><img src="/illustrations/example.png" width="${width}" height="90" alt="An owl"/><figcaption>Owl.</figcaption></figure>`;
  const blocks = content(
    `<div class="sn">1. </div><div class="def">A bird.</div>${figure(120)}<br/><div class="cs"><div class="col"><b>Hawk owl</b></div>, <div class="cd">an owl.</div>${figure(400)}${figure(120)}</div><div class="sn">2. </div><div class="def">A plan.</div>${figure(120)}<div class="legend"><i>a </i>Beak.</div>`
  );
  expect(
    blocks.map((block) =>
      'content' in block
        ? block.content.map((child) => (child.kind === 'figure' ? child.wide : child.kind))
        : block.kind
    )
  ).toEqual([
    [false, 'definition'],
    ['text', 'definition', true, true],
    ['definition', false, 'legend'],
  ]);
});

describe('ordered lexical content', () => {
  test.each([
    'A',
    'A-',
    'Abacus',
    'Aback',
    'Abandon',
    'Abler',
    'Abluent',
    'Accentuation',
    'Admitted',
    'Apotheosis',
    'Bookful',
    'Canadian',
    'Capsulated',
    'Concessionary',
    'Dispose',
    'Pay',
    'Rough',
    'Vegetable',
    'Mezzanine',
    'For',
    'Dreadly',
    'Elves',
    'Extempore',
    'Fiddle',
    'Fumatory',
    'Fusel oil',
    'Gaekwar',
    'Gagtooth',
    'Gan',
    'Gassy',
    'Glister',
    'Good',
    'Gyve',
    'Habit',
    'Hang',
    'He',
    'Fad',
    'Poseuse',
    'Inadvertency',
    'Cottonseed',
    'Pulmobranchiate',
    'Ammoniac',
    'I',
    'I.O.U',
    'Index',
    'Jibb',
    'Kingdom',
    'Meninges',
    'Mun',
    'Tody',
    'Zastrugi',
  ])('preserves source text and order for %s', (key) => {
    const html = entrySource(key).replace(/<figure>.*?<\/figure>/gs, '');
    const entry = parseEntry(key, html);
    const actual = entry.homographs
      .map(
        (homograph) =>
          homograph.header.map((part) => ('html' in part ? plain(part.html) : part.text)).join('') +
          text(homograph.content)
      )
      .join('');
    expect(normalized(actual)).toBe(normalized(plain(preprocess(html))));
  });

  test('keeps repeated definitions, notes, etymologies, synonyms and usage blocks', () => {
    const blocks = content(
      '<div class="ety">First origin.</div><div class="ety">Second origin.</div><div class="def">First meaning.</div><div class="def">Second meaning.</div><div class="note">First note.</div><div class="note">Second note.</div><div class="syn">First synonyms.</div><div class="syn">Second synonyms.</div><div class="usage">First usage.</div><div class="usage">Second usage.</div>'
    );
    expect(blocks.map((block) => block.kind)).toEqual([
      'etymology',
      'etymology',
      'definition',
      'note',
      'note',
      'synonyms',
      'synonyms',
      'usage',
      'usage',
    ]);
    expect(text(blocks)).toBe(
      'First origin.Second origin.First meaning.Second meaning.First note.Second note.First synonyms.Second synonyms.First usage.Second usage.'
    );
  });

  test('keeps a leading language qualifier with its inflection block', () => {
    const blocks = content(
      '; E. <div class="plu"><i>pl.</i> <div class="plw">Examples</div>; L. pl. <div class="plw">Exempla</div>.</div><div class="def">Meaning.</div>'
    );
    expect(blocks[0]).toEqual(
      expect.objectContaining({ kind: 'forms', html: expect.stringContaining('E. ') })
    );
    expect(text(blocks)).toBe('E. pl. Examples; L. pl. Exempla.Meaning.');
  });

  test('preserves spaces around inline references without separating word fragments', () => {
    const blocks = content('<div class="def">See <div class="er">Guide</div>; <i>a</i>foot.</div>');
    expect(text(blocks)).toBe('See Guide; afoot.');
  });

  test('retains bare text and unknown elements before and after structured content', () => {
    const blocks = content(
      'Intro <i>text</i>.<div class="def">Meaning.</div>Same as <div class="er">Other</div>.'
    );
    expect(text(blocks)).toBe('Intro text.Meaning.Same as Other.');
  });

  test('keeps embedded headwords inline in definitions and alternate spellings', () => {
    const blocks = content(
      '<div class="def">Called <h2 class="hw">Example</h2>.</div><div class="altsp">Also <h2 class="hw">Variant</h2>.</div>'
    );
    expect(JSON.stringify(blocks)).not.toContain('<h2');
    expect(text(blocks)).toBe('Called Example.Also Variant.');
  });

  test('keeps inline authors at their original positions and quotation authors separate', () => {
    const blocks = content(
      '<div class="def">Meaning.</div>“First.” <div class="au">One.</div> “Second.” <div class="au">Two.</div><div class="q">Long quotation. <div class="qau">Three.</div></div><div class="rj"><div class="au">Four.</div><div class="qau">Five.</div></div>'
    );
    expect(text(blocks)).toContain('“First.” One. “Second.” Two.');
    expect(blocks.at(-1)).toEqual({
      kind: 'quotation',
      html: 'Long quotation.',
      authors: ['Three.', 'Four.', 'Five.'],
    });
  });
});

test('preserves sense-local synonyms and standalone usage', () => {
  const acknowledgment = parseEntry('Acknowledgement', entrySource('Acknowledgement'))
    .homographs[0];
  const third = acknowledgment.content.find(
    (block) => block.kind === 'sense' && block.number === '3.'
  );
  if (third?.kind !== 'sense') throw new Error('Missing third sense');
  expect(third.content.some((block) => block.kind === 'synonyms')).toBe(true);
  expect(acknowledgment.content.some((block) => block.kind === 'synonyms')).toBe(true);
  const artifact = parseEntry('Artifact', entrySource('Artifact')).homographs[0];
  for (const sense of artifact.content.filter((block) => block.kind === 'sense')) {
    expect(sense.content.some((block) => block.kind === 'synonyms')).toBe(true);
  }
  expect(artifact.content.some((block) => block.kind === 'synonyms')).toBe(false);
  const blocks = content(
    '<div class="sn">1.</div><div class="def">First.</div><div class="sn">2.</div><div class="usage">Usage for the second sense.</div><div class="def">Second.</div>'
  );
  expect(blocks.map((block) => block.kind)).toEqual(['sense', 'sense']);
  expect(preprocess('<div class="q"><i>word</i> . . . another.</div>')).toContain(
    '</em> . . . another.'
  );
});

test('allows explicit lexical scope only for notes and synonyms', () => {
  const html = preprocess(
    '<div class="syn" data-scope="homograph">Whole entry.</div><div class="syn" data-scope="sense">Sense.</div><div class="syn" data-scope="other">Other.</div><div class="note" data-scope="homograph">Whole-entry note.</div><div class="def" data-scope="sense">Meaning.</div>'
  );
  expect(html.match(/data-scope/g)).toHaveLength(3);
  const blocks = content(
    '<div class="sn">1.</div><div class="def">First.</div><div class="sn">2.</div><div class="def">Second.</div><div class="syn" data-scope="homograph">Whole-entry comparison.</div>'
  );
  expect(blocks.at(-1)).toEqual({ kind: 'synonyms', html: 'Whole-entry comparison.' });
});

test('places a numbered-sense comparison after its lettered subsenses', () => {
  const blocks = content(
    '<div class="sd">I.</div><div class="sn">1.</div><div class="sd">(a)</div><div class="def">First case.</div><div class="note">Local note.</div><div class="sd">(b)</div><div class="def">Second case.</div><div class="syn" data-scope="sense">Both cases.</div><div class="sn">2.</div><div class="def">Another meaning.</div>'
  );
  const section = blocks[0];
  if (section.kind !== 'sense') throw new Error('Missing Roman section');
  const first = section.content[0];
  if (first.kind !== 'sense') throw new Error('Missing numbered sense');
  expect(first.content.map((block) => block.kind)).toEqual(['sense', 'sense', 'synonyms']);
  const subsense = first.content[0];
  if (subsense.kind !== 'sense') throw new Error('Missing lettered subsense');
  expect(subsense.content.at(-1)).toEqual({ kind: 'note', html: 'Local note.' });
  expect(first.content.at(-1)).toEqual({ kind: 'synonyms', html: 'Both cases.' });
  expect(section.content).toHaveLength(2);
});

test('keeps an explicitly extended secondary definition in its sense', () => {
  const blocks = content(
    '<div class="sn">1.</div><div class="def">A person.</div><div class="specif">Also</div><div class="def2"><div class="pos">adjective</div><div class="def">Descriptive.</div></div><div class="au">Writer.</div><div class="sn">2.</div><div class="def">A language.</div>'
  );
  expect(blocks.map((block) => block.kind)).toEqual(['sense', 'sense']);
  const first = blocks[0];
  if (first.kind !== 'sense') throw new Error('Missing first sense');
  expect(first.content.at(-1)?.kind).toBe('section');
  expect(text(first.content)).toBe('A person.AlsoadjectiveDescriptive.Writer.');
});

test('keeps unintroduced secondary parts of speech at homograph level', () => {
  const blocks = content(
    '<div class="sn">1.</div><div class="sd">(a)</div><div class="def">First.</div><div class="sd">(b)</div><div class="def">Second.</div><div class="def2"><div class="pos">noun</div><div class="def">Another part of speech.</div></div><div class="col">A compound</div><div class="def">Its meaning.</div>'
  );
  expect(blocks.map((block) => block.kind)).toEqual(['sense', 'section', 'compound']);
});

test.each(['note', 'syn'])(
  'keeps a sense-scoped %s after a sense-local compound with its numbered sense',
  (className) => {
    const blocks = content(
      `<div class="sn">1.</div><div class="def">First.</div><div class="cs" data-scope="sense"><div class="col">A phrase</div><div class="cd">Its meaning.</div></div><div class="${className}" data-scope="sense">Applies to the first sense.</div><div class="sn">2.</div><div class="def">Second.</div>`
    );
    expect(blocks.map((block) => block.kind)).toEqual(['sense', 'sense']);
    const first = blocks[0];
    if (first.kind !== 'sense') throw new Error('Missing first sense');
    expect(first.content.map((block) => block.kind)).toEqual([
      'definition',
      'compound',
      className === 'note' ? 'note' : 'synonyms',
    ]);
  }
);

test('keeps unscoped notes with their sense and scoped notes at homograph level', () => {
  const blocks = content(
    '<div class="sn">1.</div><div class="def">Meaning.</div><div class="note">Sense note.</div><div class="note" data-scope="homograph">Whole-entry note.</div>'
  );
  const sense = blocks[0];
  if (sense.kind !== 'sense') throw new Error('Missing sense');
  expect(sense.content.at(-1)).toEqual({ kind: 'note', html: 'Sense note.' });
  expect(blocks.at(-1)).toEqual({ kind: 'note', html: 'Whole-entry note.' });
});

test('keeps attributions with the note or trailing derivative line they close', () => {
  const blocks = content(
    '<div class="sn">1.</div><div class="def">First.</div><div class="sn">2.</div><div class="def">Second.</div><div class="note">A note.</div><div class="rj"><div class="au">Author.</div></div>– <div class="wordforms"><div class="wf">Example-ness</div>, <div class="pos">noun</div></div><div class="rj"><div class="au">Writer.</div></div><br/>'
  );
  const visible = blocks.filter((block) => !('html' in block) || plain(block.html).trim());
  expect(visible.map((block) => block.kind)).toEqual(['sense', 'sense', 'forms']);
  const second = blocks[1];
  if (second.kind !== 'sense') throw new Error('Missing sense');
  expect(text(second.content)).toBe('Second.A note. Author.');
  expect(text(blocks.filter((block) => block.kind === 'forms'))).toBe('Example-ness, noun Writer.');
});

test('keeps a run-in derivative in its sense when sense content follows it', () => {
  const blocks = content(
    '<div class="sn">1.</div><div class="def">First.</div>– <div class="wordforms"><div class="wf">Example-ic</div></div><div class="q">A quotation.</div><div class="sn">2.</div><div class="def">Second.</div>'
  );
  expect(blocks.map((block) => block.kind)).toEqual(['sense', 'sense']);
  const first = blocks[0];
  if (first.kind !== 'sense') throw new Error('Missing sense');
  expect(first.content.map((block) => block.kind)).toEqual(['definition', 'forms', 'quotation']);
});

test('omits verifier metadata without removing lexical abbreviations', () => {
  const entry = parseEntry(
    'Example',
    '<h2 class="hw">Example</h2><div class="ety">AS. example.</div><div class="def">Meaning.</div><div class="ver">AS</div>'
  );
  expect(text(entry.homographs[0].content)).toBe('AS. example.Meaning.');
  expect(preprocess('<div class="ver">PJC</div>')).toBe('');
});

test('keeps punctuation adjacent when joining forms across source wrappers', () => {
  const blocks = content(
    '<div class="plu"><i>pl.</i> E. <div class="plw">Forms</div></div>, L. <div class="plw">Forma</div>.'
  );
  expect(text(blocks)).toBe('pl. E. Forms, L. Forma.');
});

test('separates explicitly identified nested definitions without splitting example words', () => {
  const entry = parseEntry(
    'Fixture',
    '<h2 class="hw">Fixture</h2><div class="sn">2.</div><div class="sd">(a)</div><div class="def"><i class="xex">re</i>join. <div class="sd" data-role="definition">(b)</div><div class="fld">(Law)</div>Second meaning.</div><div class="au">Author.</div>'
  );
  const sense = entry.homographs[0]?.content[0];
  if (sense?.kind !== 'sense') throw new Error('Missing numbered sense');
  expect(
    sense.content.map((block) => (block.kind === 'sense' ? block.number : block.kind))
  ).toEqual(['(a)', '(b)']);
  const first = sense.content[0];
  const second = sense.content[1];
  if (first?.kind !== 'sense' || second?.kind !== 'sense') throw new Error('Missing subsenses');
  expect(first.content).toEqual([{ kind: 'definition', html: '<em class="xex">re</em>join. ' }]);
  expect(second.content.at(-1)).toEqual({ kind: 'text', html: '<span class="au">Author.</span>' });
});

test('keeps overloaded nested reference markers inline unless their role is explicit', () => {
  const entry = parseEntry(
    'Reference',
    '<h2 class="hw">Reference</h2><div class="sd">(a)</div><div class="def">See Illust. <div class="sd">(b)</div> of <div class="er">Bird</div>.</div>'
  );
  const first = entry.homographs[0]?.content[0];
  if (first?.kind !== 'sense') throw new Error('Missing first subsense');
  expect(entry.homographs[0]?.content).toHaveLength(1);
  expect(first.content[0]).toEqual({
    kind: 'definition',
    html: 'See Illust. <span class="sd">(b)</span> of <a class="er" href="/entry/bird">Bird</a>.',
  });
  expect(
    preprocess(
      '<div class="def" data-role="definition">Body.</div><div class="sd" data-role="unknown">(b)</div>'
    )
  ).not.toContain('data-role');
});

test.each([
  ['note', 'note'],
  ['syn', 'synonyms'],
])('names an earlier owner of a %s without changing source order', (className, kind) => {
  const blocks = content(
    `<div class="sn">1.</div><div class="def">First.</div><div class="sn">2.</div><div class="def">Second.</div><div class="sn">3.</div><div class="def">Third.</div><div class="${className}" data-scope="sense:2">About the second meaning.</div>`
  );
  expect(blocks.map((block) => block.kind).slice(0, 3)).toEqual(['sense', 'sense', 'sense']);
  expect(blocks.slice(3)).toMatchObject([
    { kind, html: 'About the second meaning.', ownerSense: '2.' },
  ]);
  expect(text(blocks)).toBe('1.First.2.Second.3.Third.About the second meaning.');
});

test('sets a closing synonym list and its usage below the senses', () => {
  const blocks = content(
    '<div class="sn">1.</div><div class="def">First.</div><div class="syn">Of the first.</div><div class="sn">2.</div><div class="sd">(a)</div><div class="def">Second.</div><div class="syn" data-scope="sense">Of the second.</div><div class="syn">Of the word.</div><div class="usage">Comparison.</div>'
  );
  expect(blocks.map((block) => block.kind)).toEqual(['sense', 'sense', 'synonyms', 'usage']);
  expect(text(blocks.slice(0, 1))).toBe('1.First.Of the first.');
  expect(text(blocks.slice(1, 2))).toBe('2.(a)Second.Of the second.');
});

test('keeps closing punctuation within its preceding lexical block', () => {
  const blocks = content(
    '<div class="syn">Similar words</div>. <div class="usage">Different uses.</div>'
  );
  expect(blocks).toEqual([
    { kind: 'synonyms', html: 'Similar words. ' },
    { kind: 'usage', html: 'Different uses.' },
  ]);
  expect(content('<div class="syn">Similar words.</div> Different text.')).toEqual([
    { kind: 'synonyms', html: 'Similar words.' },
    { kind: 'text', html: ' Different text.' },
  ]);
});
