import { useSyncExternalStore, type CSSProperties } from 'react';
import { followStorage } from './bookmarks';

const DEFAULT = 100;
/** Percentages of the size that the reader chose in the browser. */
const STOPS = [85, DEFAULT, 115, 130, 145, 160];

const STEP = 'px-2 enabled:cursor-pointer enabled:hover:text-foreground';

function readSize(): number {
  return parseFloat(document.documentElement.style.fontSize) || DEFAULT;
}

/** Changes the size of everything but the open menu, whose slider stays under the pointer. */
function chooseSize(percent: number): void {
  const menu = document.querySelector<HTMLElement>('[popover]:popover-open');
  if (menu) {
    const { left, top } = menu.getBoundingClientRect();
    const zoom = ((parseFloat(menu.style.zoom) || 1) * readSize()) / percent;
    menu.style.zoom = String(zoom);
    // Browsers draw a double border as one line when it is thinner than 3 pixels.
    menu.style.borderWidth = `${3 / zoom}px`;
    menu.style.positionArea = 'none';
    menu.style.margin = '0';
    menu.style.left = `${left / zoom}px`;
    menu.style.top = `${top / zoom}px`;
    menu.addEventListener(
      'toggle',
      ({ newState }) => {
        if (newState === 'closed') menu.removeAttribute('style');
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
  const stop = STOPS.indexOf(current);
  const style: CSSProperties & Record<'--stops', number> = { '--stops': STOPS.length - 1 };
  return (
    <div
      className="flex gap-0.5 px-2 pt-1.5 pb-0.5 font-serif leading-none text-muted-foreground"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        aria-label="Smaller text"
        disabled={stop === 0}
        className={`${STEP} text-[0.75rem]`}
        onClick={() => chooseSize(STOPS[stop - 1])}
      >
        A
      </button>
      <input
        type="range"
        aria-label="Text size"
        aria-valuetext={`${current}%`}
        min={0}
        max={STOPS.length - 1}
        value={stop}
        className="text-size-slider"
        style={style}
        onChange={({ target }) => chooseSize(STOPS[target.valueAsNumber])}
      />
      <button
        type="button"
        aria-label="Larger text"
        disabled={stop === STOPS.length - 1}
        className={`${STEP} text-[1.25rem]`}
        onClick={() => chooseSize(STOPS[stop + 1])}
      >
        A
      </button>
    </div>
  );
}
