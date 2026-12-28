/** Pixels of the type that a sample is measured in. */
const MEASURED = 100;

/** What draws a sample, with its size in rems. */
interface Sample {
  width: number;
  height: number;
  html: string;
}

/**
 * Measures a sample of a typeface or of a size of type on the page, because its styles set it.
 * Returns what draws it at a scale, in a line of type of `size` rems.
 */
export function measureSample(html: string, size: number): (scale: number) => Sample {
  const probe = document.createElement('span');
  probe.style.cssText = `position:absolute;white-space:nowrap;line-height:1;font-size:${MEASURED}px`;
  probe.innerHTML = html;
  document.body.append(probe);
  const bounds = probe.getBoundingClientRect();
  probe.remove();
  return (scale) => {
    const height = (bounds.height / MEASURED) * size * scale;
    // Large letters stand mostly above their baseline, so it moves down to center them in the line.
    const drop = 0.3 * (height - size);
    return {
      width: (bounds.width / MEASURED) * size * scale,
      height,
      html: `<span style="font-size:${scale}em;vertical-align:${-drop}rem">${html}</span>`,
    };
  };
}
