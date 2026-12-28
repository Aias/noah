/** Milliseconds that the old page takes to fade out, and the new one to fade in after it. */
const OUT = 100;
const IN = 400;
/** Milliseconds that a word over the text takes to give way to the next. */
const CHANGE = 220;
/** The parts of a page that change from one to the next: all but the lines between columns. */
const PARTS = 'header, .columns > div > div, .title, .contents, .plates';

function fade(
  elements: Iterable<Element>,
  frames: Keyframe[],
  timing: KeyframeAnimationOptions
): Animation[] {
  return Array.from(elements, (element) =>
    element.animate(frames, { easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)', ...timing })
  );
}

export function fadeOut(page: Element): Animation[] {
  return fade(page.querySelectorAll(PARTS), [{ opacity: 0 }], { duration: OUT, fill: 'forwards' });
}

/** Whether the lines between columns stand in the same places on two pages, within a pixel. */
function sharesLines(page: Element, other: Element): boolean {
  const [lines, others] = [page, other].map((either) =>
    Array.from(either.querySelectorAll('.columns > div + div'), (column) =>
      column.getBoundingClientRect()
    )
  );
  return (
    lines.length === others.length &&
    lines.every(
      ({ left, height }, i) => Math.hypot(left - others[i].left, height - others[i].height) < 1
    )
  );
}

/**
 * Fades pages in once the old ones are gone, which began to fade `elapsed` milliseconds ago. The
 * lines fade too unless the pages share them.
 */
export function fadeIn(pages: Element[], old: Element[], elapsed: number): Animation[] {
  const delay = Math.max(0, OUT - elapsed);
  const keepsLines = old.every((other) => sharesLines(pages[0], other));
  return [
    ...fade(keepsLines ? [] : old, [{ opacity: 0 }], { duration: delay, fill: 'forwards' }),
    ...fade(
      keepsLines ? pages.flatMap((page) => [...page.querySelectorAll(PARTS)]) : pages,
      [{ opacity: 0 }, {}],
      {
        duration: IN,
        delay,
        fill: 'backwards',
      }
    ),
  ];
}

/**
 * Changes a word over the text. The old one leaves in the direction of the text and the new one
 * follows it. While a word is still arriving, it only changes its letters.
 */
export function changeWord(slot: Element, word: string, isForward: boolean): void {
  const old = slot.querySelector<HTMLElement>(':scope > :not([inert])');
  if ((old?.textContent ?? '') === word) return;
  if (old && word && old.getAnimations().length) {
    old.textContent = word;
    return;
  }
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const away = (share: number) => ({
    opacity: 0,
    translate: isStill ? 'none' : `0 ${isForward ? share : -share}%`,
  });
  const timing = { duration: CHANGE, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' };
  if (old) {
    old.inert = true;
    const leaving = old.animate([away(-40)], { ...timing, fill: 'forwards' });
    void leaving.finished.then(() => old.remove());
  }
  if (!word) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.ariaHasPopup = 'dialog';
  button.textContent = word;
  slot.append(button);
  button.animate([away(40), {}], timing);
}
