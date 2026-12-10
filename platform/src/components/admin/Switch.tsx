'use client';

import { useState, useTransition } from 'react';

/** Großer Ein/Aus-Schalter, der sofort speichert. */
export default function Switch({ label, hint, initial, onChange, red }: { label: string; hint?: string; initial: boolean; onChange: (v: boolean) => Promise<void>; red?: boolean }) {
  const [on, setOn] = useState(initial);
  const [, start] = useTransition();
  return (
    <div className="a-item">
      <div className="a-item__t"><span className="a-item__n">{label}</span>{hint && <small>{hint}</small>}</div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} className={'a-sw' + (red ? ' a-sw--red' : '')}
        onClick={() => { const v = !on; setOn(v); start(() => onChange(v)); }}><span /></button>
    </div>
  );
}
