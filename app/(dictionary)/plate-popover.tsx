import { HoverPopover } from '~/lib/hover-popover';
import { GALLERY, hrefOf } from './format';

/** The picture of the gallery at a place on the page, or a link in the text to one. */
function plateAt(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element) || target.closest('.plates mark')) return null;
  return target.closest<HTMLAnchorElement>(
    `.plates > a, .dictionary a[href^="${hrefOf(GALLERY)}/"]:not(figure > a)`
  );
}

/** Shows beside a picture what it illustrates, and beside a link to a picture the picture. */
export function PlatePopover({ read }: { read: (plate: HTMLAnchorElement) => Promise<string> }) {
  return (
    <HoverPopover
      sourceAt={plateAt}
      read={read}
      aria-label="From the illustrations"
      className="hover-popover plate-popover panel"
    />
  );
}
