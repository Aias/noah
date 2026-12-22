import { describe, expect, test } from 'bun:test';
import { parseEntry } from './build-db.ts';
import { readDictionarySource } from './dictionary-source';

const source = readDictionarySource();

function entrySource(key: string): string {
  const html = source.get(key);
  if (html === undefined) throw new Error(`Missing dictionary entry: ${key}`);
  return html;
}

describe('dictionary extraction recovery', () => {
  test.each([
    ['Bechic', 'adjective'],
    ['Capitol', 'noun'],
    ['Creep', 'intransitive verb'],
    ['Forth', 'adverb'],
    ['Furthest', 'superlative adjective'],
    ['Gallinae', 'plural noun'],
    ['Heritage', 'noun'],
    ['Pulpy', 'adjective'],
    ['Upbraid', 'transitive verb'],
  ])('%s has the part of speech that the page prints', (key, partOfSpeech) => {
    expect(parseEntry(key, entrySource(key)).homographs[0]?.partOfSpeech).toBe(partOfSpeech);
  });

  test('keeps Admeasure and Admeasurement as separate numbered entries', () => {
    const verb = parseEntry('Admeasure', entrySource('Admeasure')).homographs[0];
    const noun = parseEntry('Admeasurement', entrySource('Admeasurement')).homographs[0];
    expect(
      verb.content.filter((block) => block.kind === 'sense').map((sense) => sense.number)
    ).toEqual(['1.', '2.']);
    expect(
      noun.content.filter((block) => block.kind === 'sense').map((sense) => sense.number)
    ).toEqual(['1.', '2.', '3.']);
    expect(JSON.stringify(noun.content)).toContain('The measure of a thing');
    expect(JSON.stringify(noun.content)).toContain('This was done by writ of');
    expect(JSON.stringify(verb.content)).not.toContain('The measure of a thing');
  });

  test.each([
    ['Alternate', 'Alternate angles', 'alternate-angles'],
    ['Type', 'Point system of type bodies', 'type-point-system'],
  ])('%s keeps the %s diagram with its compound definition', (key, name, image) => {
    const compound = parseEntry(key, entrySource(key)).homographs[0]?.content.find(
      (block) => block.kind === 'compound' && block.headwords.includes(name)
    );
    if (compound?.kind !== 'compound') throw new Error(`Missing ${name} compound`);
    expect(JSON.stringify(compound.content)).toContain(`/illustrations/${image}.png`);
  });

  test.each([
    'Undoubtful',
    'Unheritable',
    'Unobjectionable',
    'Unzealous',
    'Unyielded',
    'Unyielding',
    'Unabolishable',
    'Undrainable',
    'Unhigh',
    'Unobnoxious',
    'Unabased',
    'Unaccommodating',
  ])('%s contains its own negative-prefix entry', (key) => {
    const entry = parseEntry(key, entrySource(key));
    expect(entry.homographs).toHaveLength(1);
    expect(entry.homographs[0]?.headword).toBe(key);
    expect(
      entry.homographs[0]?.content.filter((block) => block.kind === 'definition')
    ).toHaveLength(1);
    expect(entry.homographs[0]?.content).toContainEqual(
      expect.objectContaining({ kind: 'definition', html: expect.stringContaining('See ') })
    );
    expect(entry.homographs[0]?.content).toContainEqual(
      expect.objectContaining({ kind: 'note', html: expect.stringContaining('/entry/un-') })
    );
  });

  test('keeps the prefix explanation and example lists under Un-', () => {
    const html = entrySource('Un-');
    expect(html.match(/<h2\b/g)).toHaveLength(2);
    expect(html).toContain('To past participles');
    expect(html).toContain('To present participles');
    expect(html).toContain('Those which have acquired an opposing or contrary');
    expect(html).toContain('is prefixed to nouns to express the absence');
    expect(html).toContain('class="er"><b>Unabolishable');
    expect(html).toContain('class="er"><b>Unyielded');
    expect(html).toContain('class="er"><b>Unyielding');
  });

  test('retains the distinct lexical definition for Unarmed', () => {
    expect(entrySource('Unarmed')).toContain('Not armed or armored');
  });

  test('keeps Rule verb definitions outside the noun compounds', () => {
    const entry = parseEntry('Rule', entrySource('Rule'));
    expect(entry.homographs.map((homograph) => homograph.partOfSpeech)).toEqual([
      'noun',
      'transitive verb',
      'intransitive verb',
    ]);
    expect(entry.homographs[0]?.content).toContainEqual(
      expect.objectContaining({ kind: 'synonyms', html: expect.stringContaining('Regulation') })
    );
    expect(JSON.stringify(entry.homographs[1]?.content)).toContain(
      'To control the will and actions'
    );
    expect(JSON.stringify(entry.homographs[2]?.content)).toContain('To have power or command');
  });

  test('places the swinging blow sense under Sidewinder, not Sidewise', () => {
    const sidewinder = parseEntry('Sidewinder', entrySource('Sidewinder'));
    const sidewise = parseEntry('Sidewise', entrySource('Sidewise'));
    const senses = sidewinder.homographs[0]?.content.filter((block) => block.kind === 'sense');
    expect(senses).toHaveLength(2);
    expect(senses?.[1]?.number).toBe('2.');
    expect(senses?.[1]?.content).toContainEqual(
      expect.objectContaining({
        kind: 'definition',
        html: expect.stringContaining('A heavy swinging blow'),
      })
    );
    expect(senses?.[1]?.content).toContainEqual(
      expect.objectContaining({ kind: 'label', html: expect.stringContaining('[Slang.]') })
    );
    expect(sidewise.homographs[0]?.partOfSpeech).toBe('adverb');
    expect(
      sidewise.homographs[0]?.content.some(
        (block) => block.kind === 'sense' || block.kind === 'label'
      )
    ).toBe(false);
    expect(sidewise.homographs[0]?.content).toContainEqual(
      expect.objectContaining({ kind: 'quotation', authors: ['Emerson.'] })
    );
  });
});
