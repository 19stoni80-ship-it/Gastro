import { peekLoginToken } from '@/lib/auth';
import { confirmLoginLink } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Anmelden' };

// Der Link aus der E-Mail meldet nicht sofort an, sondern erst nach einem Klick.
// So können Virenscanner, die Links in E-Mails vorab öffnen, den Link nicht verbrauchen.
export default async function LinkPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  const t = token ? await peekLoginToken(token, 'login') : null;
  return (
    <main className="shell">
      <p className="brand">Restaurant-Verwaltung</p>
      <h1 style={{ fontSize: 34 }}>Anmelden</h1>
      {t ? (
        <form className="card" action={confirmLoginLink}>
          <input type="hidden" name="token" value={token} />
          <p className="muted">Angemeldet wird: <strong style={{ color: 'var(--ink)' }}>{t.email}</strong></p>
          <button className="btn btn--block" type="submit">Jetzt anmelden</button>
        </form>
      ) : (
        <div className="card">
          <p className="notice notice--error" role="alert">
            Dieser Anmelde-Link ist abgelaufen oder wurde schon benutzt.
          </p>
          <a className="btn btn--block" href="/login">Neuen Link anfordern</a>
        </div>
      )}
    </main>
  );
}
