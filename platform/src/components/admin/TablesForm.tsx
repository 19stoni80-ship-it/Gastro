'use client';

import { useState } from 'react';

type Row = { seats: number; count: number; online: number };

/** Tischgrößen mit Anzahl; „davon online“ hält Tische für Telefon und Laufkundschaft frei. */
export default function TablesForm({ rows: initial, duration }: { rows: Row[]; duration: number }) {
  const [rows, setRows] = useState<Row[]>(initial.length ? initial : [{ seats: 2, count: 4, online: 4 }, { seats: 4, count: 4, online: 4 }]);
  const set = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => {
    if (j !== i) return x;
    const n = { ...x, ...patch };
    if (patch.count !== undefined && x.online === x.count) n.online = n.count; // „alle online“ mitziehen
    n.online = Math.min(n.online, n.count);
    return n;
  }));
  const total = rows.reduce((s, r) => s + r.count, 0);
  const seatsTotal = rows.reduce((s, r) => s + r.count * r.seats, 0);
  const num = (v: string) => Math.max(0, Math.min(100, Math.floor(Number(v) || 0)));
  return (
    <>
      {rows.map((r, i) => (
        <div key={i} className="a-card" style={{ gap: 8 }}>
          <div className="grid2" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            <div className="field"><label htmlFor={`s${i}`}>Plätze</label>
              <input id={`s${i}`} name="seats" inputMode="numeric" value={r.seats} onChange={(e) => set(i, { seats: Math.max(1, Math.min(50, num(e.target.value))) })} /></div>
            <div className="field"><label htmlFor={`c${i}`}>Anzahl</label>
              <input id={`c${i}`} name="count" inputMode="numeric" value={r.count} onChange={(e) => set(i, { count: num(e.target.value) })} /></div>
            <div className="field"><label htmlFor={`o${i}`}>online</label>
              <input id={`o${i}`} name="online" inputMode="numeric" value={r.online} onChange={(e) => set(i, { online: num(e.target.value) })} /></div>
          </div>
          <div className="a-row">
            <span className="muted small">{r.count} {r.count === 1 ? 'Tisch' : 'Tische'} für {r.seats}{r.online < r.count ? `, ${r.count - r.online} nur telefonisch` : ''}</span>
            <button type="button" className="a-small a-small--danger" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`Tische für ${r.seats} entfernen`}>Entfernen</button>
          </div>
        </div>
      ))}
      <button type="button" className="a-add" onClick={() => setRows([...rows, { seats: 6, count: 1, online: 1 }])}>+ Weitere Tischgröße</button>
      <p className="muted">Zusammen: {total} Tische mit {seatsTotal} Plätzen.</p>
      <div className="field">
        <label htmlFor="duration">So lange ist ein Tisch pro Reservierung belegt</label>
        <select id="duration" name="duration" defaultValue={String(duration)}>
          {[60, 90, 120, 150, 180, 240].map((m) => <option key={m} value={m}>{m % 60 ? `${Math.floor(m / 60)},5 Stunden` : `${m / 60} ${m === 60 ? 'Stunde' : 'Stunden'}`}</option>)}
        </select>
      </div>
      <button className="btn btn--block">Tische speichern</button>
    </>
  );
}
