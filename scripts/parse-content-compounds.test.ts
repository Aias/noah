import { describe, expect, test } from 'bun:test';
import { parseEntry } from './parse-entry';
import { preprocess } from './source-preprocessing';
import { content, entrySource, plain, text } from './test-fixtures';

describe('sense hierarchy and compounds', () => {
  test('retains Roman sections, numeric senses and lettered subsenses', () => {
    const blocks = content(
      '<div class="sd">I</div><div class="sn">1.</div><div class="fld">(Arch.)</div><div class="sd">(a)</div><div class="def">First submeaning.</div><div class="sd">(b)</div><div class="def">Second submeaning.</div><div class="sn">2.</div><div class="def">Second meaning.</div><div class="sd">II</div><div class="def">Second section.</div>'
    );
    expect(blocks.filter((block) => block.kind === 'sense').map((block) => block.number)).toEqual([
      'I',
      'II',
    ]);
    const first = blocks[0];
    if (first.kind !== 'sense') throw new Error('Missing Roman section');
    expect(
      first.content.filter((block) => block.kind === 'sense').map((block) => block.number)
    ).toEqual(['1.', '2.']);
    const sense = first.content[0];
    if (sense.kind !== 'sense') throw new Error('Missing numbered sense');
    expect(sense.content.map((block) => block.kind)).toEqual(['label', 'sense', 'sense']);
    expect(
      sense.content.filter((block) => block.kind === 'sense').map((block) => block.number)
    ).toEqual(['(a)', '(b)']);
  });

  test('collapses duplicate empty sense markers without dropping a label', () => {
    const blocks = content(
      '<div class="sn">1.</div><div class="fld">(Med.)</div><div class="sn">1.</div><div class="def">Meaning.</div>'
    );
    expect(blocks).toHaveLength(1);
    expect(text(blocks)).toBe('1.(Med.)Meaning.');
  });

  test.each([
    ['Box', 'Box turtle'],
    ['Cross', 'Cross bottony'],
    ['Give', 'To give on'],
    ['Pocket', 'deep pocket'],
    ['Soul', 'Soul scot'],
    ['Turn', 'To turn on'],
    ['Way', 'To go the way of all the earth'],
  ])('preserves whitespace before the compound alias connector in %s', (key, headword) => {
    const compound = parseEntry(key, entrySource(key))
      .homographs.flatMap((homograph) => homograph.content)
      .find(
        (block) =>
          block.kind === 'compound' && block.headwords.length > 1 && block.headwords[0] === headword
      );
    if (compound?.kind !== 'compound') throw new Error(`Missing compound: ${headword}`);
    expect(plain(compound.headwordHtml)).toContain(`${headword} or `);
  });

  test.each([
    ['Grass', 'Grass parrakeet', 'any of several'],
    ['Grass', 'Grass plover', 'the upland'],
    ['Tangle', 'Blue tangle', 'See Dangleberry'],
  ])('preserves words split across definition tags in %s: %s', (key, headword, phrase) => {
    const compound = parseEntry(key, entrySource(key))
      .homographs.flatMap((homograph) => homograph.content)
      .find((block) => block.kind === 'compound' && block.headwords[0] === headword);
    if (compound?.kind !== 'compound') throw new Error(`Missing compound: ${headword}`);
    expect(text(compound.content)).toContain(phrase);
  });

  test('keeps trailing quotations and lettered senses with their compound', () => {
    const blocks = content(
      '<div class="sn">1.</div><div class="def">Main meaning.</div><div class="cs"><div class="mcol"><div class="col">First phrase</div> or <div class="col">Other phrase</div></div><div class="sd">(a)</div><div class="cd">First meaning.</div></div><div class="q">Phrase quotation.</div><div class="sd">(b)</div><div class="cd">Second meaning.</div><div class="syn">Root synonyms.</div><div class="usage">Root usage.</div>'
    );
    expect(blocks.map((block) => block.kind)).toEqual(['sense', 'compound', 'synonyms', 'usage']);
    const compound = blocks[1];
    if (compound.kind !== 'compound') throw new Error('Missing compound');
    expect(compound.headwords).toEqual(['First phrase', 'Other phrase']);
    expect(compound.headwordHtml).toContain(' or ');
    expect(
      compound.content.filter((block) => block.kind === 'sense').map((block) => block.number)
    ).toEqual(['(a)', '(b)']);
    const first = compound.content[0];
    if (first.kind !== 'sense') throw new Error('Missing compound sense');
    expect(first.content.at(-1)?.kind).toBe('quotation');
  });

  test('keeps compound etymology and definitions after an early closing wrapper', () => {
    const blocks = content(
      '<div class="cs"><div class="col">First phrase</div><div class="sd">(a)</div><div class="cd">First meaning.</div></div><div class="sd">(b)</div><div class="def">Second meaning.</div><div class="col">Second phrase</div><div class="ety">Origin.</div><div class="cd">Other meaning.</div>'
    );
    expect(blocks.map((block) => block.kind)).toEqual(['compound', 'compound']);
    expect(
      blocks.filter((block) => block.kind === 'compound').map((block) => text(block.content))
    ).toEqual(['(a)First meaning.(b)Second meaning.', 'Origin.Other meaning.']);
  });

  test('does not turn empty definitions or explicit separators into compound aliases', () => {
    const blocks = content(
      '<div class="col">First phrase</div><div class="cd"/>. – <div class="col">Second phrase</div><div class="cd">Meaning.</div><div class="col">Third phrase</div> – <div class="col">Fourth phrase</div><div class="cd">Other meaning.</div>'
    );
    expect(
      blocks.filter((block) => block.kind === 'compound').map((block) => block.headwords)
    ).toEqual([['First phrase'], ['Second phrase'], ['Third phrase'], ['Fourth phrase']]);
  });

  test('keeps bare compound explanations and definitions outside a cs wrapper', () => {
    const blocks = content(
      '<div class="col">First phrase</div>, bare meaning.<div class="col">Second phrase</div><div class="cd">Second meaning.</div>'
    );
    expect(
      blocks.filter((block) => block.kind === 'compound').map((block) => text(block.content))
    ).toEqual([', bare meaning.', 'Second meaning.']);
  });
});

test('keeps an explicitly scoped compound and its continuation in its numbered sense', () => {
  const blocks = content(
    '<div class="sn">1.</div><div class="def">Mineral.</div><div class="cs" data-scope="sense"><div class="col">A mineral variety</div><div class="cd">Its description.</div></div><div class="q">An example.</div><div class="qau">Writer.</div><div class="sn">2.</div><div class="def">A color.</div><div class="cs"><div class="col">A general compound</div><div class="cd">Another description.</div></div>'
  );
  expect(blocks.map((block) => block.kind)).toEqual(['sense', 'sense', 'compound']);
  const first = blocks[0];
  if (first.kind !== 'sense') throw new Error('Missing mineral sense');
  const compound = first.content.at(-1);
  if (compound?.kind !== 'compound') throw new Error('Missing mineral compound');
  expect(compound.content.at(-1)).toEqual({
    kind: 'quotation',
    html: 'An example.',
    authors: ['Writer.'],
  });
});

test('names the sense of Agreement synonyms and keeps Amethyst compounds in sense one', () => {
  const agreement = parseEntry('Agreement', entrySource('Agreement')).homographs[0];
  const third = agreement.content.find((block) => block.kind === 'sense' && block.number === '3.');
  if (third?.kind !== 'sense') throw new Error('Missing Agreement sense three');
  expect(third.content.filter((block) => block.kind === 'sense')).toHaveLength(2);
  expect(agreement.content.find((block) => block.kind === 'synonyms')).toMatchObject({
    ownerSense: '3.',
  });

  const amethyst = parseEntry('Amethyst', entrySource('Amethyst')).homographs[0];
  const first = amethyst.content.find((block) => block.kind === 'sense' && block.number === '1.');
  if (first?.kind !== 'sense') throw new Error('Missing Amethyst sense one');
  expect(first.content.some((block) => block.kind === 'compound')).toBe(true);
  expect(amethyst.content.some((block) => block.kind === 'compound')).toBe(false);
});

test.each([
  ['Abide', 'Followed by by:'],
  ['Aboard', '(Naut.):'],
])('keeps the compound introduction outside the final sense in %s', (key, phrase) => {
  const blocks = parseEntry(key, entrySource(key)).homographs[0].content;
  const compoundIndex = blocks.findIndex((block) => block.kind === 'compound');
  expect(compoundIndex).toBeGreaterThan(0);
  const lastSenseIndex = blocks
    .slice(0, compoundIndex)
    .findLastIndex((block) => block.kind === 'sense');
  expect(text(blocks.slice(lastSenseIndex + 1, compoundIndex)).trim()).toBe(phrase);
});

test('keeps foreign compound marks with headings and out of lookup names', () => {
  const blocks = content(
    '<div class="sn">1.</div><div class="def">Meaning.</div><div class="cs">‖<div class="col">First phrase</div><div class="cd">First.</div> – ‖<div class="col">Second phrase</div><div class="cd">Second.</div></div>'
  );
  expect(blocks.map((block) => block.kind)).toEqual(['sense', 'compound', 'compound']);
  const compounds = blocks.filter((block) => block.kind === 'compound');
  expect(compounds.map((block) => block.headwords)).toEqual([['First phrase'], ['Second phrase']]);
  expect(compounds.map((block) => plain(block.headwordHtml))).toEqual([
    '‖First phrase',
    '‖Second phrase',
  ]);
});

test('treats isolated hyphens as compound separators without changing lexical hyphens', () => {
  const blocks = content(
    '<div class="ety">prefix-suffix</div><div class="cs">- <div class="col">First phrase</div> - <div class="col">Second phrase</div><div class="cd">Meaning.</div></div>'
  );
  expect(blocks.map((block) => block.kind)).toEqual(['etymology', 'compound', 'compound']);
  expect(text([blocks[0]])).toBe('prefix-suffix');
});

test('removes compound separator dashes while retaining adjacent author punctuation and prose', () => {
  const blocks = content(
    '<div class="cs"><div class="col">First phrase</div><div class="cd">Meaning – with qualification.</div><div class="qau">Author</div>. – <div class="mcol"><div class="col">Second phrase</div>, or <div class="col">Another phrase</div></div><div class="cd">Other meaning.</div></div>'
  );
  const compounds = blocks.filter((block) => block.kind === 'compound');
  expect(compounds).toHaveLength(2);
  expect(text(compounds[0].content)).toBe('Meaning – with qualification.Author.');
  expect(compounds[1].headwords).toEqual(['Second phrase', 'Another phrase']);
});

test('keeps a parenthetical plural-use marker inline without splitting a compound', () => {
  const blocks = content(
    '<div class="col">Example phrase</div><div class="def">One meaning;</div><div class="plu">(pl.)</div><div class="def">multiple meanings.</div>'
  );
  expect(blocks).toHaveLength(1);
  const compound = blocks[0];
  if (compound.kind !== 'compound') throw new Error('Missing compound');
  expect(compound.content.map((block) => block.kind)).toEqual([
    'definition',
    'label',
    'definition',
  ]);
});

test('retains mixed compound heading spans without widening their emphasis', () => {
  const blocks = content(
    '<div class="mcol"><div class="col">First name</div> or <div class="col">Second name</div> (<div class="spn">Species</div>)</div><div class="cd">Meaning.</div>'
  );
  const compound = blocks[0];
  if (compound?.kind !== 'compound') throw new Error('Missing compound');
  expect(compound.headwords).toEqual(['First name', 'Second name']);
  expect(compound.headwordHtml).toBe(
    '<span class="mcol"><span class="col">First name</span> or <span class="col">Second name</span> (<span class="spn">Species</span>)</span>'
  );
});

test('indexes complete compound names without expanding displayed ellipses', () => {
  const blocks = content(
    '<div class="mcol"><div class="col" data-headword="At close range">At close</div> (or <div class="col" data-headword="At long range">long</div>) <div class="col" data-headword="">range</div></div><div class="cd">Meaning.</div>'
  );
  const compound = blocks[0];
  if (compound?.kind !== 'compound') throw new Error('Missing compound');
  expect(compound.headwords).toEqual(['At close range', 'At long range']);
  expect(plain(compound.headwordHtml)).toBe('At close (or long) range');
  expect(preprocess('<div class="def" data-headword="Wrong">Meaning.</div>')).not.toContain(
    'data-headword'
  );
});
