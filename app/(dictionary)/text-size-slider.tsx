import { useSyncExternalStore, type CSSProperties } from 'react';
import { followStorage } from './bookmarks';

const DEFAULT = 100;
/** Percentages of the size that the reader chose in the browser. */
const STOPS = [85, DEFAULT, 115, 130, 145, 160];

function readSize(): number {
  return parseFloat(document.documentElement.style.fontSize) || DEFAULT;
}

/** Changes the size of everything but the open menu, whose slider stays under the pointer. */
function chooseSize(percent: number): void {
  const menu = document.querySelector<HTMLElement>('[popover]:popover-open');
  if (menu) {
    const zoom = parseFloat(menu.style.zoom) || 1;
    menu.style.zoom = String((zoom * readSize()) / percent);
    menu.addEventListener(
      'toggle',
      ({ newState }) => {
        if (newState === 'closed') menu.style.zoom = '';
      },
      { once: true }
    );
  }
  document.documentElement.style.fontSize = `${percent}%`;
  localStorage.setItem('text-size', String(percent));
  dispatchEvent(new Event('storage'));
}

export function TextSizeSlider() {
  const current = useSyncExternalStore(followStorage, readSize, () => DEFAULT);
  const style: CSSProperties & Record<'--stops', number> = { '--stops': STOPS.length - 1 };
  return (
    <div
      className="flex items-center gap-2.5 px-4 pt-0.5 pb-1.5 font-serif leading-none text-muted-foreground"
      onClick={(event) => event.stopPropagation()}
    >
      <span aria-hidden className="text-[0.75rem]">
        A
      </span>
      <input
        type="range"
        aria-label="Text size"
        aria-valuetext={`${current}%`}
        min={0}
        max={STOPS.length - 1}
        value={STOPS.indexOf(current)}
        className="text-size-slider"
        style={style}
        onChange={({ target }) => chooseSize(STOPS[target.valueAsNumber])}
      />
      <span aria-hidden className="text-[1.25rem]">
        A
      </span>
    </div>
  );
}
