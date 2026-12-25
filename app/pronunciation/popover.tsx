'use client';

import './guide.css';
import { useEffect, useRef } from 'react';
import { HOVER_DELAY } from '~/(dictionary)/words';

const parts = new Map<string, Promise<string>>();

function readPart(id: string): Promise<string> {
  const known = parts.get(id);
  if (known) return known;
  const part = fetch(`/api/pronunciation/${id}`).then((response) => {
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

/** Shows the part of the guide that a link names beside it, until the returned function is called. */
function followLinks(popover: HTMLElement): () => void {
  const stopped = new AbortController();
  const { signal } = stopped;
  let timer = 0;
  /** The link that the popover stands beside, or will when its part has loaded. */
  let source: HTMLAnchorElement | null = null;
  let shown = '';
  /** What the last press was made with, and whether the popover was open under it. */
  let press = { touch: false, open: false };

  async function fill(link: HTMLAnchorElement): Promise<boolean> {
    const id = link.hash.slice(1);
    const wanted = source;
    const html = await readPart(id);
    if (source !== wanted) return false;
    popover.innerHTML = html;
    popover.scrollTop = 0;
    shown = id;
    return true;
  }

  async function show(link: HTMLAnchorElement): Promise<void> {
    source = link;
    if (!(await fill(link)) || !link.isConnected) return;
    popover.hidePopover();
    popover.showPopover({ source: link });
  }

  function hide(): void {
    clearTimeout(timer);
    source = null;
    popover.hidePopover();
  }

  function rest(target: EventTarget | null): void {
    clearTimeout(timer);
    if (target instanceof Node && popover.contains(target)) return;
    const link = linkAt(target);
    if (link && link === source) return;
    timer = window.setTimeout(() => (link ? void show(link) : hide()), HOVER_DELAY);
  }

  document.addEventListener(
    'pointerover',
    ({ target, pointerType }) => {
      if (pointerType !== 'touch') rest(target);
    },
    { signal }
  );
  document.addEventListener(
    'focusin',
    ({ target }) => {
      if (target instanceof Element && target.matches(':focus-visible')) rest(target);
    },
    { signal }
  );
  document.addEventListener(
    'scroll',
    ({ target }) => {
      if (target !== popover) hide();
    },
    { signal, capture: true, passive: true }
  );
  document.addEventListener(
    'pointerdown',
    ({ pointerType }) => {
      press = { touch: pointerType === 'touch', open: popover.matches(':popover-open') };
    },
    { signal, capture: true }
  );
  document.addEventListener(
    'click',
    (event) => {
      const link = linkAt(event.target);
      if (event.metaKey || event.ctrlKey) return;
      if (event.target instanceof Node && popover.contains(event.target)) {
        if (!link) return;
        if (link.hash.slice(1) === shown) hide();
        else {
          event.preventDefault();
          void fill(link);
        }
      } else if (press.touch && (link || press.open)) {
        event.preventDefault();
        event.stopPropagation();
        if (link) void show(link);
      }
    },
    { signal, capture: true }
  );
  popover.addEventListener(
    'toggle',
    ({ newState }) => {
      if (newState === 'closed') source = null;
    },
    { signal }
  );
  return () => {
    hide();
    stopped.abort();
  };
}

export function GuidePopover() {
  const popover = useRef<HTMLDivElement>(null);
  useEffect(() => (popover.current ? followLinks(popover.current) : undefined), []);
  return <div ref={popover} popover="auto" aria-label="Guide to Pronunciation" className="guide" />;
}
