'use client';

import { useState } from 'react';

/** Adresse zum Abschreiben/Kopieren, mit Knopf. */
export default function CopyField({ id, label, value }: { id: string; label: string; value: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="a-copy">
        <input id={id} readOnly value={value} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="btn btn--small btn--ghost" onClick={async () => {
          try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* manuell kopieren */ }
        }}>{done ? 'Kopiert ✓' : 'Kopieren'}</button>
      </div>
    </div>
  );
}
