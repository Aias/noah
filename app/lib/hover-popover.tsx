import './hover-popover.css';
import { useEffect, useRef, type ComponentProps } from 'react';
import { HOVER_DELAY } from '~/(dictionary)/words';

interface Contents<Source extends HTMLElement> {
  /** What the popover would stand beside at a place on the page, if anything. */
  sourceAt: (target: EventTarget | null, isTouched: boolean) => Source | null;
  /** Reads the HTML for a source, with the same promise for the same HTML. */
  read: (source: Source) => Promise<string | undefined>;
}

/** Shows a popover beside its source when the pointer, focus or a finger rests there. */
function followPointer<Source extends HTMLElement>(
  popover: HTMLElement,
  { sourceAt, read }: Contents<Source>
): () => void {
  const stopped = new AbortController();
  const { signal } = stopped;
  let timer = 0;
  /** What the popover stands beside, or will when its contents have loaded. */
  let source: Source | null = null;
  let shown: Promise<string | undefined> | undefined;
  /** What the last press was made with, and what the open popover stood beside. */
  let press: { touch: boolean; beside: Source | null } = { touch: false, beside: null };

  async function fill(wanted: Source): Promise<boolean> {
    const before = source;
    const reading = read(wanted);
    const html = await reading;
    if (source !== before || !html) return false;
    popover.innerHTML = html;
    popover.scrollTop = 0;
    shown = reading;
    return true;
  }

  async function show(wanted: Source): Promise<void> {
    source = wanted;
    const isFilled = await fill(wanted);
    if (source !== wanted) return;
    // Closes it, and makes the browser forget the side where it last fitted.
    popover.replaceWith(popover);
    if (isFilled && wanted.isConnected) popover.showPopover({ source: wanted });
  }

  function hide(): void {
    clearTimeout(timer);
    source = null;
    popover.hidePopover();
  }

  function rest(target: EventTarget | null): void {
    clearTimeout(timer);
    if (target instanceof Node && popover.contains(target)) return;
    const next = sourceAt(target, false);
    if (next && next === source) return;
    timer = window.setTimeout(() => (next ? void show(next) : hide()), HOVER_DELAY);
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
  addEventListener('popstate', hide, { signal });
  document.addEventListener(
    'pointerdown',
    ({ pointerType }) => {
      const isOpen = popover.matches(':popover-open');
      press = { touch: pointerType === 'touch', beside: isOpen ? source : null };
    },
    { signal, capture: true }
  );
  document.addEventListener(
    'click',
    (event) => {
      const next = sourceAt(event.target, press.touch);
      if (event.metaKey || event.ctrlKey) return;
      if (event.target instanceof Node && popover.contains(event.target)) {
        if (!next) return;
        if (read(next) === shown) hide();
        else {
          event.preventDefault();
          void fill(next);
        }
      } else if (press.touch && (next || press.beside)) {
        event.preventDefault();
        event.stopPropagation();
        if (next && next !== press.beside) void show(next);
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

/** A popover beside what the pointer, focus or a finger rests on. */
export function HoverPopover<Source extends HTMLElement>({
  sourceAt,
  read,
  ...props
}: Contents<Source> & ComponentProps<'div'>) {
  const popover = useRef<HTMLDivElement>(null);
  useEffect(
    () => (popover.current ? followPointer(popover.current, { sourceAt, read }) : undefined),
    [sourceAt, read]
  );
  return <div ref={popover} popover="auto" {...props} />;
}

/** Remembers what was read from each address, except what failed to load. */
export function readOnce<Result>(
  read: (address: string) => Promise<Result>
): (address: string) => Promise<Result> {
  const known = new Map<string, Promise<Result>>();
  return (address) => {
    const reading = known.get(address) ?? read(address);
    reading.catch(() => known.delete(address));
    known.set(address, reading);
    return reading;
  };
}
