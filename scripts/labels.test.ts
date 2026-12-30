import { describe, expect, it } from 'bun:test';
import type { LexicalBlock } from '../app/lib/types';
import { labeledWith, labelsIn, linkLabels } from './labels';

const label = (html: string): LexicalBlock => ({
  kind: 'label',
  html: linkLabels(`<span class="fld">${html}</span>`),
});
const sense = (number: string, ...content: LexicalBlock[]): LexicalBlock => ({
  kind: 'sense',
  number,
  content,
});

describe('labels', () => {
  it.each([
    ['[Prov. Eng. &amp; Scot.]', ['provincial', 'england', 'scotland']],
    ['(R. C. Ch.)', ['roman_catholic_church']],
    ['[U.S.]', ['united_states']],
    ['(Zoo\u0308l.)', ['zoölogy']],
    ['[obs. <span class="plain">or', ['obsolete']],
    ['(Physics)', ['physics']],
    ['[Phil. Islands]', ['philippine_islands']],
    ['[Phil. i. 3]', []],
    ['(Crim. Law)', ['criminal_law']],
    ['(O. Eng. &amp; Scots Law)', ['old', 'england', 'scots_law']],
    ['[New Eng.]', ['new_england']],
  ])('links the abbreviations in %s', (html, slugs) => {
    expect(Array.from(labelsIn([label(html)]))).toEqual(slugs);
  });

  it('finds the meanings with a label among the others', () => {
    const etymology: LexicalBlock = { kind: 'etymology', html: '[AS.]' };
    const [first, second] = [sense('1.', label('(Naut.)')), sense('2.', label('[Obs.]'))];
    const whole = [etymology, label('(Naut.)'), first, second];
    expect(labeledWith([etymology, first, second], 'nautical')).toEqual([first]);
    expect(labeledWith(whole, 'nautical')).toEqual(whole.slice(1));
    expect(labeledWith(whole, 'rare')).toEqual([]);
  });
});
