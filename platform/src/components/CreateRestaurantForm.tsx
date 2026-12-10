'use client';

import { useActionState } from 'react';
import { createRestaurant, type PlatformState } from '@/app/plattform/actions';

export default function CreateRestaurantForm() {
  const [state, action, pending] = useActionState<PlatformState, FormData>(createRestaurant, undefined);
  return (
    <form className="card" action={action}>
      <h2 style={{ fontSize: 22 }}>Neues Restaurant</h2>
      {state?.error && <p className="notice notice--error" role="alert">{state.error}</p>}
      {state?.ok && <p className="notice notice--ok" role="status">{state.ok}</p>}
      <div className="grid2">
        <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" required placeholder="Pizzeria Bella Vista" /></div>
        <div className="field"><label htmlFor="slug">Kurzname</label><input id="slug" name="slug" required pattern="[a-z0-9-]{2,60}" placeholder="bella-vista" /></div>
        <div className="field">
          <label htmlFor="style">Stil</label>
          <select id="style" name="style" defaultValue="pizzeria">
            <option value="pizzeria">Pizzeria / Italienisch</option>
            <option value="taverne">Griechische Taverne</option>
            <option value="gasthaus">Österreichisches Gasthaus</option>
            <option value="asia">Asia (dunkel)</option>
            <option value="modern">Modern / neutral</option>
          </select>
        </div>
        <div className="field"><label htmlFor="domain">Domain (optional)</label><input id="domain" name="domain" placeholder="www.bella-vista.at" /></div>
        <div className="field"><label htmlFor="owner">E-Mail des Wirts (optional)</label><input id="owner" name="owner" type="email" placeholder="wirt@example.com" /></div>
      </div>
      <button className="btn" type="submit" disabled={pending}>Anlegen{' '}und Einladung schicken</button>
    </form>
  );
}
