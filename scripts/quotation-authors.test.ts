import { describe, expect, test } from 'bun:test';
import { parseEntry } from './parse-entry';
import { entryQuotations, quotationAuthor } from './quotation-authors';
import { filedName, leadingTo, linkAuthors } from './quoted-authors';

describe('quotation authors', () => {
  test('names attribution variants by the full name of their author', () => {
    expect(quotationAuthor('Milton.', 'Abate')).toEqual({
      slug: 'john_milton',
      name: 'John Milton',
      cited: 'Milton.',
      citation: null,
      isShared: false,
    });
    expect(quotationAuthor('MIlton', 'Abate').slug).toBe('john_milton');
    expect(quotationAuthor('B. Jonson.', 'Abate').slug).toBe(
      quotationAuthor('Ben Jonson.', 'Abate').slug
    );
    expect(quotationAuthor('Nobody in Particular.', 'Abate')).toMatchObject({
      slug: 'nobody_in_particular',
      name: 'Nobody in Particular.',
    });
  });

  test('keeps cited works as citations', () => {
    expect(quotationAuthor('Milton (Comus).', 'Abate')).toEqual({
      slug: 'john_milton',
      name: 'John Milton',
      cited: 'Milton.',
      citation: 'Milton (Comus).',
      isShared: false,
    });
    expect(quotationAuthor('Wycliff [Matt. xxvii. 51, 52].', 'Abate').cited).toBe('Wycliff.');
    expect(quotationAuthor('Huxley, 1870.', 'Abate').cited).toBe('Huxley.');
  });

  test('attributes scripture references to the Bible', () => {
    for (const reference of [
      'Gen. xli. 20.',
      '1 Sam. xxi. 13.',
      'I Kings xiii. 4.',
      'Luke 8: 25.',
      'Prov. xxix 3.',
      'Jude 21.',
      '2. John 10.',
      'Phil. 7 (Rev. Ver.).',
      'Bible, 1551. Rom. viii. 21.',
    ]) {
      expect(quotationAuthor(reference, 'Abate')).toEqual({
        slug: 'bible',
        name: 'Bible',
        cited: 'Bible.',
        citation: reference,
        isShared: false,
      });
    }
    expect(quotationAuthor('I. Taylor (The Alphabet).', 'Abate').cited).toBe('I. Taylor.');
  });

  test('separates authors who share a printed form', () => {
    expect(quotationAuthor('Gray.', 'Adnate').name).toBe('Asa Gray');
    expect(quotationAuthor('Gray.', 'Annals').name).toBe('Thomas Gray');
  });

  test('collects every attributed quotation in an entry', () => {
    const entry = parseEntry(
      'Example',
      '<h2 class="hw">Example</h2><span class="sn">1.</span><span class="def">First.</span>' +
        '<span class="q">One quote. <span class="qau">Shak.</span></span>' +
        '<span class="sn">2.</span><span class="def">Second.</span>' +
        '<span class="q">Another quote. <span class="qau">Bacon.</span><span class="qau">Dryden.</span></span>' +
        '<span class="q">Unattributed.</span>' +
        '<span class="sn">3.</span><span class="def">Third.</span> “A short quote.” <span class="au">Pope.</span> [Obs.] <span class="au">Spenser.</span>'
    );
    expect(entryQuotations(entry).map(({ name }) => name)).toEqual([
      'William Shakespeare',
      'Francis Bacon',
      'John Dryden',
      'Alexander Pope',
    ]);
  });

  test('finds the author after a label or an explanation, and of words in a definition', () => {
    const quoted = (html: string) =>
      entryQuotations(parseEntry('Example', `<h2 class="hw">Example</h2>${html}`)).map(
        ({ name, html }) => `${name}: ${html.replace(/<[^>]*>/g, '')}`
      );
    const author = '<div class="rj"><div class="au">Shak.</div></div>';
    const word = '<i class="xex">example</i>';
    for (const html of [
      `<div class="def">First. </div>“An ${word}.” <div class="mark">[Obs.] </div>${author}`,
      `<div class="def">First. </div>“An ${word}” [<i>i. e.</i>, a case]. ${author}`,
      `<div class="def">First; <div class="as">as, “an ${word}.” </div></div>${author}`,
      `<div class="wordforms"><div class="wf">Examples</div></div>“An ${word}.” ${author}`,
    ])
      expect(quoted(html)).toEqual([
        expect.stringMatching(/^William Shakespeare: an example\.?$/i),
      ]);
    expect(quoted(`<div class="def">The “best man.” </div>${author}`)).toEqual([]);
    expect(
      quoted(`<div class="def">A “house.” </div><div class="mark">[Obs.]</div>${author}`)
    ).toEqual([]);
  });

  test('links names in running text to the people that they are certain to mean', () => {
    const html = '“Pale gray.” <span class="au">Gray.</span>';
    const link = (html: string, key: string) =>
      JSON.stringify(linkAuthors([{ kind: 'text', html }], key, () => true));
    expect(link(html, 'Annals')).toContain('#/authors/thomas_gray');
    expect(link(html.slice(13), 'Annals')).not.toContain('#/authors');
    expect(link(html.slice(13), 'Adnate')).toContain('#/authors/asa_gray');
  });

  test('puts the last name of an author first', () => {
    expect(
      [
        'John Quincy Adams',
        'Thomas De Quincey',
        'George Colman the Younger',
        'Anthony Ashley-Cooper, 3rd Earl of Shaftesbury',
        'George Anson, 1st Baron Anson',
        'Sir Frederick Pollock, 3rd Baronet and Frederic William Maitland',
        'The Spectator (1711–1714)',
        'Robert of Gloucester',
      ].map(filedName)
    ).toEqual([
      'Adams, John Quincy',
      'De Quincey, Thomas',
      'Colman, George the Younger',
      'Shaftesbury, Anthony Ashley-Cooper, 3rd Earl of',
      'Anson, George, 1st Baron',
      'Pollock, Sir Frederick, 3rd Baronet, and Frederic William Maitland',
      'Spectator, The (1711–1714)',
      'Robert of Gloucester',
    ]);
  });

  test('finds the definitions that quote one author', () => {
    const [{ content }] = parseEntry(
      'Example',
      '<h2 class="hw">Example</h2><span class="sn">1.</span><span class="def">First.</span>' +
        '<span class="q">One quote. <span class="qau">Shak.</span></span>' +
        '<span class="sn">2.</span><span class="def">Second.</span>' +
        '<span class="q">Another quote. <span class="qau">Shak.</span></span>' +
        '<span class="q">A third quote. <span class="qau">Bacon.</span></span>'
    ).homographs;
    const found = JSON.stringify(leadingTo(content, ({ authors }) => authors.includes('Bacon.')));
    expect(found.match(/Bacon|First|Second|Shak|"\d\."/g)).toEqual(['"2."', 'Second', 'Bacon']);
    expect(found).toContain('<mark>A third quote.');
    const html = '“One.” <span class="au">Shak.</span> “Two.” <span class="au">Bacon.</span>';
    expect(
      leadingTo([{ kind: 'definition', html }], ({ authors }) => authors.includes('Bacon.'))
    ).toEqual([{ kind: 'definition', html: html.replace('“Two.”', '<mark>$&</mark>') }]);
  });

  test('records the sense or compound that owns each quotation', () => {
    const entry = parseEntry(
      'Example',
      '<h2 class="hw">Example</h2><span class="pos">noun</span><span class="sn">1.</span><span class="sd">(a)</span><span class="def">First.</span>' +
        '<span class="q">One quote. <span class="qau">Shak.</span></span>' +
        '<span class="cs"><span class="col"><b>Example case</b></span>, <span class="cd">A case.</span></span>' +
        '<span class="q">Another quote. <span class="qau">Bacon.</span></span>' +
        '<h2 class="hw">Example</h2><span class="pos">transitive verb</span><span class="def">To show.</span>' +
        '<span class="q">A third quote. <span class="qau">Dryden.</span></span>'
    );
    expect(entryQuotations(entry).map(({ owner }) => owner)).toEqual([
      { id: '1-1-a', label: 'noun 1. (a)' },
      { id: 'example_case', label: 'Example case' },
      { id: '2', label: 'transitive verb' },
    ]);
  });
});
