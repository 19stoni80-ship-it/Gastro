'use client';

import { useActionState } from 'react';
import { addPhoneReservation } from '@/app/verwaltung/actions';

export default function PhoneReservationForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(addPhoneReservation, {});
  const v = state.values ?? {};
  return (
    <form action={action} className="a-card a-form" key={JSON.stringify(v)}>
      <div className="grid2">
        <div className="field"><label htmlFor="date">Datum</label><input id="date" name="date" type="date" required min={today} defaultValue={v.date || today} /></div>
        <div className="field"><label htmlFor="time">Uhrzeit</label><input id="time" name="time" type="time" required step={900} defaultValue={v.time || '19:00'} /></div>
      </div>
      <div className="field"><label htmlFor="guests">Personen</label><input id="guests" name="guests" inputMode="numeric" required defaultValue={v.guests || '2'} /></div>
      <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" required defaultValue={v.name} /></div>
      <div className="field"><label htmlFor="phone">Telefon (optional)</label><input id="phone" name="phone" type="tel" defaultValue={v.phone} /></div>
      <div className="field"><label htmlFor="note">Anmerkung (optional)</label><input id="note" name="note" defaultValue={v.note} /></div>
      {state.error && <p className="notice notice--error" role="alert">{state.error}</p>}
      {state.offerWithout && <label className="a-check"><input type="checkbox" name="without_table" /> Trotzdem eintragen, ohne Tisch</label>}
      <button className="btn btn--block" disabled={pending}>Reservierung eintragen</button>
    </form>
  );
}
