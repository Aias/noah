'use client';

import './pronunciation/guide.css';
import { useEffect, useRef } from 'react';
import { followPointer } from '~/lib/hover-popover';

const parts = new Map<string, Promise<string>>();

/** Reads the root, or the part of the guide to pronunciation, that a link names. */
function readPart(link: HTMLAnchorElement): Promise<string> {
  const address = link.getAttribute('href') ?? '';
  const known = parts.get(address);
  if (known) return known;
  const part = fetch(address.replace(/#\/?/, '/')).then((response) => {
    if (!response.ok) throw new Error(`${address} did not load`);
    return response.text();
  });
  part.catch(() => parts.delete(address));
  parts.set(address, part);
  return part;
}

/** The link to such a part at a place on the page, unless it stands in that part. */
function linkAt(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null;
  const link = target.closest<HTMLAnchorElement>('a[href^="/pronunciation#"], a[href^="#/roots/"]');
  return link?.closest(`[id="${link.hash.slice(1)}"]`) ? null : link;
}

export function FrontMatterPopover() {
  const popover = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      popover.current
        ? followPointer(popover.current, { sourceAt: linkAt, read: readPart })
        : undefined,
    []
  );
  return (
    <div
      ref={popover}
      popover="auto"
      aria-label="From the front matter"
      className="hover-popover guide panel"
    />
  );
}
