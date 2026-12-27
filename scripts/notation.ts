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
