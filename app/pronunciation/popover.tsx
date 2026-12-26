'use client';

import './guide.css';
import { useEffect, useRef } from 'react';
import { followPointer } from '~/lib/hover-popover';

const parts = new Map<string, Promise<string>>();

/** Reads the part of the guide that a link names. */
function readPart({ hash }: HTMLAnchorElement): Promise<string> {
  const id = hash.slice(1);
  const known = parts.get(id);
  if (known) return known;
  const part = fetch(`/pronunciation/${id}`).then((response) => {
    if (!response.ok) throw new Error(`Section ${id} did not load`);
    return response.text();
  });
  part.catch(() => parts.delete(id));
  parts.set(id, part);
  return part;
}

/** The link to a part of the guide at a place on the page, unless it stands in that part. */
function linkAt(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null;
  const link = target.closest<HTMLAnchorElement>('a[href^="/pronunciation#"]');
  return link?.closest(`[id="${link.hash.slice(1)}"]`) ? null : link;
}

export function GuidePopover() {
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
      aria-label="Guide to Pronunciation"
      className="hover-popover guide panel"
    />
  );
}
