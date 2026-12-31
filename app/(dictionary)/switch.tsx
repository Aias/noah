import type { ReactNode } from 'react';

/** A row with a switch at its end, which a click anywhere on the row turns on or off. */
export function Switch({
  isOn,
  onChange,
  children,
}: {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      className="group flex w-full cursor-pointer items-center justify-between gap-5 px-4 py-1.5 text-left hover:bg-muted"
      onClick={() => onChange(!isOn)}
    >
      <span>{children}</span>
      <span className="flex h-4 w-7 shrink-0 items-center justify-center rounded-full border-[1.25px] border-muted-foreground transition-colors duration-150 ease-out group-aria-checked:border-foreground group-aria-checked:bg-foreground">
        <span className="size-2.25 -translate-x-1.5 rounded-full bg-muted-foreground transition-[translate,background-color] duration-150 ease-out group-aria-checked:translate-x-1.5 group-aria-checked:bg-background" />
      </span>
    </button>
  );
}
