'use client';

import { useActionState } from 'react';
import { changePassword, requestReset, setNewPassword, type FormState } from '@/app/login/actions';

function Notice({ state }: { state: FormState }) {
  if (state?.error) return <p className="notice notice--error" role="alert">{state.error}</p>;
  if (state?.ok) return <p className="notice notice--ok" role="status">{state.ok}</p>;
  return null;
}

export function ResetRequestForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestReset, undefined);
  return (
    <form className="card" action={action}>
      <Notice state={state} />
      <div className="field">
        <label htmlFor="email">E-Mail-Adresse</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
      </div>
      <button className="btn btn--block" type="submit" disabled={pending}>Link zum Zurücksetzen schicken</button>
      <a href="/login" className="small">Zurück zur Anmeldung</a>
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setNewPassword, undefined);
  return (
    <form className="card" action={action}>
      <Notice state={state} />
      <input type="hidden" name="token" value={token} />
      <div className="field">
        <label htmlFor="password">Neues Passwort (mindestens 10 Zeichen)</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} />
      </div>
      <div className="field">
        <label htmlFor="password2">Neues Passwort wiederholen</label>
        <input id="password2" name="password2" type="password" autoComplete="new-password" required minLength={10} />
      </div>
      <button className="btn btn--block" type="submit" disabled={pending}>Passwort speichern und anmelden</button>
    </form>
  );
}

export function ChangePasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, undefined);
  return (
    <form className="card" action={action}>
      <h2 style={{ fontSize: 22 }}>{hasPassword ? 'Passwort ändern' : 'Passwort festlegen'}</h2>
      {!hasPassword && (
        <p className="muted small">Sie melden sich bisher per E-Mail-Link an. Mit einem Passwort geht es auch ohne E-Mail.</p>
      )}
      <Notice state={state} />
      <input type="email" name="username" autoComplete="username" hidden readOnly />
      {hasPassword && (
        <div className="field">
          <label htmlFor="current">Bisheriges Passwort</label>
          <input id="current" name="current" type="password" autoComplete="current-password" required />
        </div>
      )}
      <div className="field">
        <label htmlFor="password">Neues Passwort (mindestens 10 Zeichen)</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} />
      </div>
      <div className="field">
        <label htmlFor="password2">Neues Passwort wiederholen</label>
        <input id="password2" name="password2" type="password" autoComplete="new-password" required minLength={10} />
      </div>
      <button className="btn" type="submit" disabled={pending}>Speichern</button>
    </form>
  );
}
