import { useEffect, useRef } from 'react';
import { followPointer } from '~/lib/hover-popover';
import { GALLERY, hrefOf } from './format';

/** The picture of the gallery at a place on the page, or the link to one. */
function plateAt(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLAnchorElement>(`.plates > a, .dictionary a[href^="${hrefOf(GALLERY)}/"]`);
}

/** Shows beside a picture what it illustrates, and beside a link to a picture the picture. */
export function PlatePopover({ read }: { read: (plate: HTMLAnchorElement) => Promise<string> }) {
  const popover = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      popover.current
        ? followPointer(popover.current, { sourceAt: plateAt, read })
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
