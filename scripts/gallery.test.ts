import { expect, test } from 'bun:test';
import { withPictures } from './gallery';

test('shows the pictures of the Appendix after the words that refer to them, or after the entry', () => {
  const link = '<a href="#/illustrations/fossils/clidastes"><i>Illust.</i> in Appendix</a>';
  const [definition, ...others] = withPictures(
    [{ kind: 'definition', html: `A genus of reptiles. See ${link}.` }],
    'clidastes'
  );
  expect(others).toEqual([]);
  expect(definition).toHaveProperty(
    'html',
    expect.stringMatching(
      /Appendix<\/a>\. <a href="#\/illustrations\/fossils\/clidastes"><img [^>]*><\/a>$/
    )
  );
  const [frost, note] = withPictures([{ kind: 'definition', html: 'White frost.' }], 'hoarfrost');
  expect(frost).toHaveProperty('html', 'White frost.');
  expect(note).toHaveProperty(
    'html',
    expect.stringMatching(/^\[See .* in Appendix<\/a>\.\] <a .*<img /)
  );
});
