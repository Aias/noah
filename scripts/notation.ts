const ABBREVIATIONS = new Map([
  ['transitive and intransitive verb', 'v. t. & i.'],
  ['intransitive and transitive verb', 'v. i. & t.'],
  ['singular and plural noun', 'n. sing. & pl.'],
  ['intransitive verb', 'v. i.'],
  ['transitive verb', 'v. t.'],
  ['participial adjective', 'p. a.'],
  ['present participle', 'p. pr.'],
  ['past participle', 'p. p.'],
  ['verbal noun', 'vb. n.'],
  ['plural noun', 'n. pl.'],
  ['third-person', '3d pers.'],
  ['second-person', '2d pers.'],
  ['adjective', 'a.'],
  ['adverb', 'adv.'],
  ['and', '&'],
  ['comparative', 'compar.'],
  ['conjunction', 'conj.'],
  ['feminine', 'fem.'],
  ['imperfect', 'imp.'],
  ['interjection', 'interj.'],
  ['masculine', 'masc.'],
  ['nominative', 'nom.'],
  ['noun', 'n.'],
  ['objective', 'obj.'],
  ['obsolete', 'obs.'],
  ['plural', 'pl.'],
  ['possessive', 'poss.'],
  ['predicative', 'pred.'],
  ['preposition', 'prep.'],
  ['present', 'pres.'],
  ['preterit', 'pret.'],
  ['pronoun', 'pron.'],
  ['proper', 'prop.'],
  ['singular', 'sing.'],
  ['superlative', 'superl.'],
  ['verb', 'v.'],
]);
const SPELLED_OUT = new RegExp(`\\b(?:${[...ABBREVIATIONS.keys()].join('|')})\\b`, 'g');

/** Shortens a part of speech as the printed book does. */
export function abbreviateSpeech(text: string): string {
  return text.replace(
    SPELLED_OUT,
    (words) => ABBREVIATIONS.get(words)?.replaceAll(' ', '\u00A0') ?? words
  );
}

/** Marks the languages that an etymology names by their initials, as in "AS." */
export function markLanguages(etymology: string): string {
  return etymology.replace(
    /(?<![\p{L}.])(?![IVX]+\.)\p{Lu}{2,}\.(?!\p{L})/gu,
    '<span class="language">$&</span>'
  );
}

/** Sets the letters of a list in italics, as in "(a)". */
export function italicizeLetters(html: string): string {
  return html.replace(/(?<=class="sd"[^>]*>\()[a-z](?=\))/g, '<em>$&</em>');
}

/** Sets the mark of a foreign word apart from the word, as in "‖Aam". */
export function markForeignWords(html: string): string {
  return html.replace(/‖(?=\p{L})/gu, '<span class="foreign">$&</span>');
}
