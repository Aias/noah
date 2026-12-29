'use client';

import './pronunciation/guide.css';
import { HoverPopover } from '~/lib/hover-popover';
import { readOnce } from '~/lib/read-once';

/** The address of a section of the guide to pronunciation, or of a numbered part of another one. */
const PART = /^\/pronunciation#|^#\/[^/]+\/\d/;

const readPart = readOnce(async (address) => {
  const response = await fetch(address.replace(/#\/?/, '/'));
  if (!response.ok) throw new Error(`${address} did not load`);
  return response.text();
});

/** Reads the part that a link names. */
const readLinked = (link: HTMLAnchorElement) => readPart(link.getAttribute('href') ?? '');

/** The link to such a part at a place on the page, unless it stands in that part. */
function linkAt(target: EventTarget | null): HTMLAnchorElement | null {
  const link = target instanceof Element ? target.closest('a') : null;
  if (!link || !PART.test(link.getAttribute('href') ?? '')) return null;
  return link.closest(`[id="${link.hash.slice(1)}"]`) ? null : link;
}

export function FrontMatterPopover() {
  return (
    <HoverPopover
      sourceAt={linkAt}
      read={readLinked}
      aria-label="From the front matter"
      className="hover-popover guide panel"
    />
  );
}
