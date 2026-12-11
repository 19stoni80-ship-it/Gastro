import { adminContext } from '@/lib/admin';
import AdminHeader from '@/components/admin/AdminHeader';
import { ChangePasswordForm } from '@/components/SimpleForms';
import { logout } from '@/app/login/actions';

export const metadata = { title: 'Konto · Verwaltung' };

export default async function Account() {
  const { session, restaurant: r } = await adminContext();
  return (
    <>
      <AdminHeader restaurant={r.name} title="Ihr Konto" back="/verwaltung/einstellungen" />
      <main className="a-main">
        <section className="a-panel">
          <p className="muted">Angemeldet als <strong style={{ color: 'var(--ink)' }}>{session.user.email}</strong></p>
          <p className="muted small">Anmelden geht mit Passwort oder mit einem Link per E-Mail.</p>
        </section>
        {!session.actingAs && <ChangePasswordForm hasPassword={session.user.has_password} />}
        <form action={logout}>
          <button className="btn btn--ghost btn--block" type="submit">Abmelden</button>
        </form>
      </main>
    </>
  );
}
