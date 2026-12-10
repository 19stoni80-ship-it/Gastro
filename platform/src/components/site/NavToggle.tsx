'use client';

import { useState } from 'react';

/** Menü-Knopf für Handys: klappt die Navigation auf und zu. */
export default function NavToggle({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="gv-nav-toggle" aria-expanded={open} aria-controls="gv-nav" onClick={() => setOpen(!open)}>
        <span className="sr-only">{label}</span>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
      <nav id="gv-nav" className={'gv-nav' + (open ? ' is-open' : '')} onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false); }}>
        {children}
      </nav>
    </>
  );
}
