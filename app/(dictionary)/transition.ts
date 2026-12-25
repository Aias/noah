/** Milliseconds that the old page takes to fade out, and the new one to fade in after it. */
const OUT = 100;
const IN = 400;

/** Fades the parts of a page that change from one to the next: all but the lines between columns. */
function fade(page: Element, frames: Keyframe[], timing: KeyframeAnimationOptions): Animation[] {
  return Array.from(page.querySelectorAll('header, header + div > div > div, .title'), (part) =>
    part.animate(frames, { easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)', ...timing })
  );
}

export function fadeOut(page: Element): Animation[] {
  return fade(page, [{ opacity: 0 }], { duration: OUT, fill: 'forwards' });
}

/** Fades a page in once the old one is gone, which began to fade `elapsed` milliseconds ago. */
export function fadeIn(page: Element, elapsed: number): Animation[] {
  const delay = Math.max(0, OUT - elapsed);
  return fade(page, [{ opacity: 0 }, {}], { duration: IN, delay, fill: 'backwards' });
}
