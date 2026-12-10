'use client';

import { useActionState, useEffect, useState } from 'react';
import { availableTimes, reserveTable } from '@/app/site-actions';
import type { Texts } from '@/lib/site';

export default function ReservationForm({ lang, t, minDate, maxDate, maxGuests, auto }: { lang: 'de' | 'en'; t: Texts; minDate: string; maxDate: string; maxGuests: number; auto: boolean }) {
  const [state, action, pending] = useActionState(reserveTable, {});
  const v = state.values ?? {};
  const [date, setDate] = useState(v.date || '');
  const [guests, setGuests] = useState(Number(v.guests || 2));
  const [time, setTime] = useState(v.time || '');
  const [times, setTimes] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);

  // Freie Uhrzeiten laden, sobald Datum und Personenzahl feststehen (auch nach einer Ablehnung neu).
  useEffect(() => {
    if (!auto || !date) { setTimes(null); return; }
    let live = true;
    setLoading(true);
    availableTimes(date, guests).then((res) => {
      if (!live) return;
      setTimes(res.times);
      setTime((cur) => (res.times.includes(cur) ? cur : ''));
      setLoading(false);
    });
    return () => { live = false; };
  }, [auto, date, guests, state]);

  if (state.ok) return <div className="gv-card gv-success" role="status"><p style={{ margin: 0 }}>{state.ok}</p></div>;
  return (
    <form action={action} className="gv-card gv-form">
      <input type="hidden" name="lang" value={lang} />
      <div className="gv-hp" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className={'gv-row' + (auto ? '' : ' gv-row--3')}>
        <label className="gv-field">{t.date}<input type="date" name="date" required min={minDate} max={maxDate} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {!auto && <label className="gv-field">{t.time}<input type="time" name="time" required step={900} defaultValue={v.time || '19:00'} /></label>}
        <label className="gv-field">{t.guests}
          <select name="guests" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
            {Array.from({ length: maxGuests }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
      </div>
      {auto && (
        <fieldset className="gv-times">
          <legend>{t.freeTimes}</legend>
          <input type="hidden" name="time" value={time} />
          {!date ? <p className="gv-muted gv-small">{t.pickDate}</p>
            : loading && times === null ? <p className="gv-muted gv-small" aria-live="polite">{t.loading}</p>
            : times && times.length === 0 ? <p className="gv-muted" role="status">{t.fullDay}</p>
            : (
              <div className="gv-times__list" aria-busy={loading}>
                {times?.map((x) => (
                  <label key={x} className="gv-time">
                    <input type="radio" name="time_pick" value={x} checked={time === x} onChange={() => setTime(x)} />
                    <span>{x}</span>
                  </label>
                ))}
              </div>
            )}
        </fieldset>
      )}
      <div className="gv-row">
        <label className="gv-field">{t.name}<input name="name" required autoComplete="name" defaultValue={v.name} /></label>
        <label className="gv-field">{t.phone}<input name="phone" type="tel" required autoComplete="tel" defaultValue={v.phone} /></label>
      </div>
      <label className="gv-field">{t.email}<input name="email" type="email" required autoComplete="email" defaultValue={v.email} /></label>
      <label className="gv-field">{t.note}<textarea name="note" rows={2} defaultValue={v.note} /></label>
      {state.error && <p className="gv-error" role="alert">{state.error}</p>}
      <button className="gv-btn gv-btn--lg" disabled={pending || (auto && !time)}>{auto ? t.bookTable : t.send}</button>
      <p className="gv-muted gv-small">{t.resLarge} {t.privacyHint}</p>
    </form>
  );
}
