// ─── Lookup cache ────────────────────────────────────────

/** normalized word → entry slug (or null if not found) */
const cache = new Map<string, string | null>();

export async function lookupWord(word: string, signal?: AbortSignal): Promise<string | null> {
  const normalized = word.toLowerCase();

  const cached = cache.get(normalized);
  if (cached !== undefined) return cached;

  try {
    const res = await fetch(`/api/lookup/${encodeURIComponent(normalized)}`, {
      signal,
    });
    if (!res.ok) return null;
    const data: { exists: boolean; slug?: string } = await res.json();
    const slug = data.exists && data.slug ? data.slug : null;
    cache.set(normalized, slug);
    return slug;
  } catch {
    // Aborted or network error — don't cache
    return null;
  }
}

// ─── Word detection ──────────────────────────────────────

interface WordAtPoint {
  word: string;
  /** Where the word stands: two places or more if it is divided between lines. */
  ranges: Range[];
}

export function getWordAtPoint(x: number, y: number): WordAtPoint | null {
  const word = getNearestWord(x, y);
  const rects = word?.ranges.flatMap((range) => Array.from(range.getClientRects()));
  const isOnWord = rects?.some(
    ({ left, right, top, bottom }) => x >= left && x <= right && y >= top && y <= bottom
  );
  return isOnWord && word ? word : null;
}

function getNearestWord(x: number, y: number): WordAtPoint | null {
  const pos = document.caretPositionFromPoint(x, y);
  if (!pos || pos.offsetNode.nodeType !== Node.TEXT_NODE) return null;
  const textNode = pos.offsetNode;
  const offset = pos.offset;

  // Skip text inside existing links
  if (textNode.parentElement?.closest('a')) return null;

  const text = textNode.textContent ?? '';

  // Find word boundaries around the offset
  let start = offset;
  let end = offset;

  const isWordChar = (ch: string) => /[a-zA-Z]/.test(ch);

  const { word: divided, index } = textNode.parentElement?.dataset ?? {};
  if (divided) {
    const pieces = document.querySelectorAll(`[data-word="${divided}"][data-index="${index}"]`);
    const ranges = Array.from(pieces, (piece) => {
      const range = document.createRange();
      range.selectNodeContents(piece);
      return range;
    });
    return { word: divided, ranges };
  }

  while (start > 0 && isWordChar(text[start - 1])) start--;
  while (end < text.length && isWordChar(text[end])) end++;

  const word = text.slice(start, end);
  if (word.length < 2) return null;

  const range = document.createRange();
  range.setStart(textNode, start);
  range.setEnd(textNode, end);

  return { word, ranges: [range] };
}

// ─── Links ───────────────────────────────────────────────

function wrapInLink(range: Range, slug: string): HTMLAnchorElement {
  const link = document.createElement('a');
  link.href = `#${encodeURIComponent(slug)}`;
  link.dataset.hoverLink = '';
  range.surroundContents(link);
  return link;
}

function unwrap(link: HTMLAnchorElement) {
  const parent = link.parentNode;
  if (!parent) return;
  parent.replaceChild(document.createTextNode(link.textContent ?? ''), link);
  parent.normalize();
}

/** Milliseconds that the pointer stays on a word before it becomes a link. */
export const HOVER_DELAY = 300;

/** Makes the word under the pointer a link to its entry, until the returned function is called. */
export function linkWords(container: HTMLElement): () => void {
  let currentWord = '';
  let links: HTMLAnchorElement[] = [];
  let timer = 0;
  let frame = 0;
  let lookup = new AbortController();

  function clear() {
    clearTimeout(timer);
    lookup.abort();
    links.forEach(unwrap);
    links = [];
    currentWord = '';
  }

  function follow({ target, clientX, clientY }: PointerEvent) {
    if (links.some((link) => target instanceof Node && link.contains(target))) return;
    const isText = target instanceof Element && !target.closest('a, button');
    const hit = isText ? getWordAtPoint(clientX, clientY) : null;
    if (hit?.word === currentWord) return;
    clear();
    if (!hit) return;
    currentWord = hit.word;
    lookup = new AbortController();
    const { signal } = lookup;
    timer = window.setTimeout(() => {
      void lookupWord(hit.word, signal).then((slug) => {
        // The ranges collapse when the page is drawn again.
        if (signal.aborted || !slug || hit.ranges.some(({ collapsed }) => collapsed)) return;
        links = hit.ranges.map((range) => wrapInLink(range, slug));
      });
    }, HOVER_DELAY);
  }

  function onPointerMove(event: PointerEvent) {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      follow(event);
    });
  }

  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerleave', clear);
  return () => {
    clear();
    cancelAnimationFrame(frame);
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('pointerleave', clear);
  };
}
