/** The address of the pages that list the sections of the book. */
export const CONTENTS = '/contents';

/** Divides the contents, a title and a list, among as many pages of a window as they need. */
export function contentsPages(html: string, track: HTMLElement): string[] {
  const section = document.createElement('section');
  section.innerHTML = `<nav class="contents full">${html}</nav>`;
  track.append(section);
  const [page, title, list] = section.querySelectorAll<HTMLElement>('nav, h1, dl');
  let rows = Array.from(list.querySelectorAll<HTMLElement>('dt, dd'));
  const pages: string[] = [];
  while (rows.length) {
    // The columns that don't fit on a page stand to the right of it.
    const { right } = list.getBoundingClientRect();
    const later = new Set(rows.filter((row) => row.getBoundingClientRect().left > right));
    for (const row of later) row.hidden = true;
    page.classList.toggle('full', later.size > 0);
    pages.push(page.outerHTML);
    for (const row of rows) row.hidden = !later.has(row);
    page.classList.add('full');
    title.hidden = true;
    rows = [...later];
  }
  section.remove();
  return pages;
}
