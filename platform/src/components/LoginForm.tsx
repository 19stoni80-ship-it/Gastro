'use client';

import { useActionState } from 'react';
import { loginWithPassword, sendLoginLink, type FormState } from '@/app/login/actions';

export default function LoginForm() {
  const [pwState, pwAction, pwPending] = useActionState<FormState, FormData>(loginWithPassword, undefined);
  const [linkState, linkAction, linkPending] = useActionState<FormState, FormData>(sendLoginLink, undefined);

  return (
    <form className="card" action={pwAction}>
      {pwState?.error && <p className="notice notice--error" role="alert">{pwState.error}</p>}
      {linkState?.error && <p className="notice notice--error" role="alert">{linkState.error}</p>}
      {linkState?.ok && <p className="notice notice--ok" role="status">{linkState.ok}</p>}
      <div className="field">
        <label htmlFor="email">E-Mail-Adresse</label>
        <input id="email" name="email" type="email" autoComplete="username" required inputMode="email"
          key={(linkState?.email ?? '') + '|' + (pwState?.email ?? '')} defaultValue={linkState?.email ?? pwState?.email ?? ''} />
      </div>
      <div className="field">
        <label htmlFor="password">Passwort</label>
        <input id="password" name="password" type="password" autoComplete="current-password" />
      </div>
      <button className="btn btn--block" type="submit" disabled={pwPending}>
        {pwPending ? 'Einen Moment …' : 'Anmelden'}
      </button>
      <a href="/login/passwort-vergessen" className="small" style={{ alignSelf: 'flex-start', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
        Passwort vergessen?
      </a>
      <p className="divider">oder ohne Passwort</p>
      <button className="btn btn--ghost btn--block" type="submit" formAction={linkAction} formNoValidate disabled={linkPending}>
        {linkPending ? 'Wird gesendet …' : 'Anmelde-Link per E-Mail schicken'}
      </button>
      <p className="muted small">Sie bekommen eine E-Mail mit einem Link. Ein Klick darauf meldet Sie an.</p>
    </form>
  );
}
