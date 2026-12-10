import { requireRestaurantSession } from '@/lib/auth';
import { restaurantById } from '@/lib/tenant';
import { ChangePasswordForm } from '@/components/SimpleForms';
import { logout } from '../login/actions';
import { backToPlatform } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Verwaltung' };

// Schritt 1: Gerüst. Die Bereiche Heute, Speisekarte, Zeiten und Fotos kommen in Schritt 3.
export default async function AdminHome() {
  const s = await requireRestaurantSession();
  const r = await restaurantById(s.restaurantId);
  return (
    <main className="shell">
      {s.actingAs && (
        <form action={backToPlatform} className="notice notice--info row" style={{ justifyContent: 'space-between' }}>
          <span>Sie sehen die Verwaltung von {r?.name} als Plattform-Admin.</span>
          <button className="btn btn--small btn--ghost" type="submit">Zurück zur Plattform</button>
        </form>
      )}
      <p className="brand">{r?.name}</p>
      <h1 style={{ fontSize: 34 }}>Verwaltung</h1>
      <div className="card">
        <p className="muted">Angemeldet als <strong style={{ color: 'var(--ink)' }}>{s.user.email}</strong></p>
        <p className="muted small">Die Bereiche Heute, Speisekarte, Zeiten und Fotos folgen im nächsten Schritt.</p>
      </div>
      {!s.actingAs && <ChangePasswordForm hasPassword={s.user.has_password} />}
      <form action={logout}>
        <button className="btn btn--ghost btn--block" type="submit">Abmelden</button>
      </form>
    </main>
  );
}
