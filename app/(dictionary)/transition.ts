/** Milliseconds that the old page takes to fade out, and the new one to fade in after it. */
const OUT = 100;
const IN = 400;
/** The parts of a page that change from one to the next: all but the lines between columns. */
const PARTS = 'header, header + div > div > div, .title, .contents, .plates';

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
    Array.from(either.querySelectorAll('header + div > div + div'), (column) =>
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
 * Fades a page in once the old ones are gone, which began to fade `elapsed` milliseconds ago. The
 * lines fade too unless the pages share them.
 */
export function fadeIn(page: Element, old: Element[], elapsed: number): Animation[] {
  const delay = Math.max(0, OUT - elapsed);
  const keepsLines = old.every((other) => sharesLines(page, other));
  return [
    ...fade(keepsLines ? [] : old, [{ opacity: 0 }], { duration: delay, fill: 'forwards' }),
    ...fade(keepsLines ? page.querySelectorAll(PARTS) : [page], [{ opacity: 0 }, {}], {
      duration: IN,
      delay,
      fill: 'backwards',
    }),
  ];
}
