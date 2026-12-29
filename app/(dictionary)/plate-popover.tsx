import { useEffect, useRef } from 'react';
import { followPointer } from '~/lib/hover-popover';
import { GALLERY, hrefOf } from './format';

/** What "[App.]" after a caption means. The preface calls the entries "the body of the work". */
const APPENDIX = Promise.resolve('Appendix-only. Not in the body of the work.');

/** The mark after a caption at a place on the page. */
function markAt(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>('.plates mark') : null;
}

/** The picture of the gallery at a place on the page, or a link to one. */
function plateAt(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element) || markAt(target)) return null;
  return target.closest<HTMLAnchorElement>(
    `.plates > a, .dictionary a[href^="${hrefOf(GALLERY)}/"]`
  );
}

/** Shows beside a picture what it illustrates, and beside a link to a picture the picture. */
export function PlatePopover({ read }: { read: (plate: HTMLAnchorElement) => Promise<string> }) {
  const popover = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      popover.current ? followPointer(popover.current, { sourceAt: plateAt, read }) : undefined,
    [read]
  );
  return (
    <div
      ref={popover}
      popover="auto"
      aria-label="From the illustrations"
      className="hover-popover plate-popover panel"
    />
  );
}

/** Shows what "[App.]" means beside it. */
export function AppendixTooltip() {
  const tooltip = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      tooltip.current
        ? followPointer(tooltip.current, { sourceAt: markAt, read: () => APPENDIX })
        : undefined,
    []
  );
  return (
    <div
      ref={tooltip}
      popover="auto"
      role="tooltip"
      className="popout tooltip scheme-dark dark:scheme-light"
    />
  );
}
