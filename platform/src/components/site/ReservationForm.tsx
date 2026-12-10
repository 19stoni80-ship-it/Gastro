'use client';

import { useActionState } from 'react';
import { reserveTable } from '@/app/site-actions';
import type { Texts } from '@/lib/site';

export default function ReservationForm({ lang, t, minDate, maxDate, maxGuests }: { lang: 'de' | 'en'; t: Texts; minDate: string; maxDate: string; maxGuests: number }) {
  const [state, action, pending] = useActionState(reserveTable, {});
  if (state.ok) return <div className="gv-card gv-success" role="status"><p style={{ margin: 0 }}>{state.ok}</p></div>;
  const v = state.values ?? {};
  return (
    <form action={action} className="gv-card gv-form">
      <input type="hidden" name="lang" value={lang} />
      <div className="gv-hp" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="gv-row gv-row--3">
        <label className="gv-field">{t.date}<input type="date" name="date" required min={minDate} max={maxDate} defaultValue={v.date} /></label>
        <label className="gv-field">{t.time}<input type="time" name="time" required step={900} defaultValue={v.time || '19:00'} /></label>
        <label className="gv-field">{t.guests}
          <select name="guests" defaultValue={v.guests || '2'}>
            {Array.from({ length: maxGuests }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
          </select>
        </label>
      </div>
      <div className="gv-row">
        <label className="gv-field">{t.name}<input name="name" required autoComplete="name" defaultValue={v.name} /></label>
        <label className="gv-field">{t.phone}<input name="phone" type="tel" required autoComplete="tel" defaultValue={v.phone} /></label>
      </div>
      <label className="gv-field">{t.email}<input name="email" type="email" required autoComplete="email" defaultValue={v.email} /></label>
      <label className="gv-field">{t.note}<textarea name="note" rows={2} defaultValue={v.note} /></label>
      {state.error && <p className="gv-error" role="alert">{state.error}</p>}
      <button className="gv-btn gv-btn--lg" disabled={pending}>{t.send}</button>
      <p className="gv-muted gv-small">{t.resLarge} {t.privacyHint}</p>
    </form>
  );
}
