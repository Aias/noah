/** The address of the pages that list the sections of the book. */
export const CONTENTS = '/contents';

/**
 * Divides the contents, a title and a list, among as many pages of a window as they need, or leaves
 * them whole if they scroll smoothly. Returns the pages with their heights in pixels.
 */
export function contentsPages(
  html: string,
  track: HTMLElement,
  isSmooth: boolean
): Array<{ html: string; height: number }> {
  const section = document.createElement('section');
  section.innerHTML = `<nav class="contents${isSmooth ? '' : ' full'}">${html}</nav>`;
  track.append(section);
  const { height } = section.getBoundingClientRect();
  if (isSmooth) {
    const whole = { html: section.innerHTML, height };
    section.remove();
    return [whole];
  }
  const [page, title, list] = section.querySelectorAll<HTMLElement>('nav, h1, dl');
  let rows = Array.from(list.querySelectorAll<HTMLElement>('dt, dd'));
  const pages: Array<{ html: string; height: number }> = [];
  while (rows.length) {
    // The columns that don't fit on a page stand to the right of it.
    const { right } = list.getBoundingClientRect();
    const later = new Set(rows.filter((row) => row.getBoundingClientRect().left > right));
    for (const row of later) row.hidden = true;
    page.classList.toggle('full', later.size > 0);
    pages.push({ html: page.outerHTML, height });
    for (const row of rows) row.hidden = !later.has(row);
    page.classList.add('full');
    title.hidden = true;
    rows = [...later];
  }
  section.remove();
  return pages;
}
