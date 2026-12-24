'use client';

import { useEffect, useState } from 'react';
import { CHOICES, CURRENT, DEFAULTS, typography, type Typography } from './typography';

const LABELS: Record<keyof Typography, string> = {
  quotations: 'Quotations and notes',
  edge: 'Edge of quotations and notes',
  quotationType: 'Type of quotations',
  size: 'Size of quotations and notes',
  authors: 'Authors',
  senses: 'Numbered senses',
  compounds: 'Compounds and synonyms',
  later: 'Added after 1913',
  key: 'Pronunciation key',
};
const STORED = 'page-typography';
const FIELD = 'rounded border border-input bg-background px-1.5 py-0.5';

function show(): void {
  document.querySelector('.dictionary')?.setAttribute('data-added', typography.later);
}

export function Tuner() {
  const [values, setValues] = useState<Typography>();

  useEffect(() => {
    const stored: Partial<Typography> = JSON.parse(localStorage.getItem(STORED) ?? '{}');
    Object.assign(typography, stored);
    show();
    // oxlint-disable-next-line react-hooks-js/set-state-in-effect
    setValues({ ...typography });
  }, []);

  function change(changed: Partial<Typography>) {
    const isLater = Object.keys(changed).every((name) => name === 'later');
    setValues({ ...Object.assign(typography, changed) });
    localStorage.setItem(STORED, JSON.stringify(typography));
    show();
    if (!isLater) dispatchEvent(new Event('typography'));
  }

  if (!values || !new URLSearchParams(location.search).has('tune')) return null;
  const names = Object.keys(CHOICES).filter((name): name is keyof Typography => name in CHOICES);
  return (
    <form
      className="fixed right-6 bottom-9 z-20 grid w-96 grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 rounded-lg border bg-popover p-3 font-sans text-xs text-popover-foreground shadow-lg"
      onSubmit={(event) => event.preventDefault()}
    >
      {names.map((name) => (
        <label key={name} className="contents">
          {LABELS[name]}
          <select
            className={FIELD}
            value={values[name]}
            onChange={({ target }) => change({ [name]: target.value })}
          >
            {CHOICES[name].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      ))}
      <div className="col-span-2 mt-1 flex justify-end gap-2">
        <button type="button" className={FIELD} onClick={() => change(CURRENT)}>
          As it was
        </button>
        <button type="button" className={FIELD} onClick={() => change(DEFAULTS)}>
          Like the book
        </button>
        <button
          type="button"
          className={FIELD}
          onClick={() => void navigator.clipboard.writeText(JSON.stringify(values))}
        >
          Copy
        </button>
      </div>
    </form>
  );
}
