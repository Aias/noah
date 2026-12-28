import { useEffect, useRef } from 'react';
import { followPointer } from '~/lib/hover-popover';
import { GALLERY, hrefOf } from './format';

/** What "[App.]" after a caption means, in the words of the preface. */
const APPENDIX = Promise.resolve('Appendix. Not in the body of the work.');

/** The picture of the gallery at a place on the page, the mark after its caption, or a link to one. */
function plateAt(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>(
    `.plates mark, .plates > a, .dictionary a[href^="${hrefOf(GALLERY)}/"]`
  );
}

/** Shows beside a picture what it illustrates, and beside a link to a picture the picture. */
export function PlatePopover({ read }: { read: (plate: HTMLAnchorElement) => Promise<string> }) {
  const popover = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      popover.current
        ? followPointer(popover.current, {
            sourceAt: plateAt,
            read: (source) => (source instanceof HTMLAnchorElement ? read(source) : APPENDIX),
          })
        : undefined,
    [read]
  );
  return (
    <div
      ref={popover}
      popover="auto"
      aria-label="From the pictures"
      className="hover-popover plate-popover panel"
    />
  );
}
