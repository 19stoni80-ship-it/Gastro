import { peekLoginToken } from '@/lib/auth';
import { NewPasswordForm } from '@/components/SimpleForms';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Neues Passwort' };

export default async function NewPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  const t = token ? await peekLoginToken(token, 'reset') : null;
  return (
    <main className="shell">
      <p className="brand">Restaurant-Verwaltung</p>
      <h1 style={{ fontSize: 34 }}>Neues Passwort</h1>
      {t ? (
        <>
          <p className="muted">Für {t.email}</p>
          <NewPasswordForm token={token} />
        </>
      ) : (
        <div className="card">
          <p className="notice notice--error" role="alert">Dieser Link ist abgelaufen oder wurde schon benutzt.</p>
          <a className="btn btn--block" href="/login/passwort-vergessen">Neuen Link anfordern</a>
        </div>
      )}
    </main>
  );
}
