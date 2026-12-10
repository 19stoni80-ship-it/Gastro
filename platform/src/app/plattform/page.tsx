import { query } from '@/lib/db';
import { requireSuperadmin } from '@/lib/auth';
import CreateRestaurantForm from '@/components/CreateRestaurantForm';
import { ChangePasswordForm } from '@/components/SimpleForms';
import { logout } from '../login/actions';
import { actAs, resendInvite } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Plattform' };

type Row = { id: string; name: string; slug: string; style: string; domains: string | null; owner_id: string | null; owner: string | null; owner_has_pw: boolean | null };

export default async function PlatformPage() {
  const s = await requireSuperadmin();
  const { rows } = await query<Row>(
    `SELECT r.id, r.name, r.slug, r.style,
            (SELECT string_agg(host, ', ') FROM domains d WHERE d.restaurant_id = r.id) AS domains,
            u.id AS owner_id, u.email AS owner, u.password_hash IS NOT NULL AS owner_has_pw
       FROM restaurants r
       LEFT JOIN LATERAL (SELECT * FROM users WHERE restaurant_id = r.id ORDER BY created_at LIMIT 1) u ON true
      ORDER BY r.name`,
  );
  return (
    <main className="shell shell--wide">
      <p className="brand">Gastro-Plattform</p>
      <h1 style={{ fontSize: 34 }}>Restaurants</h1>
      <div className="card scroll">
        <table className="list">
          <thead><tr><th>Name</th><th>Domain</th><th>Wirt</th><th>Stil</th><th><span className="sr-only">Aktionen</span></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><a href={`/plattform/${r.id}`}><strong>{r.name}</strong></a><br /><span className="muted small">{r.slug}</span></td>
                <td>{r.domains || <span className="muted">–</span>}</td>
                <td>
                  {r.owner ? (
                    <>
                      {r.owner}
                      <br />
                      <span className="muted small">{r.owner_has_pw ? 'Passwort gesetzt' : 'noch kein Passwort'}</span>
                    </>
                  ) : <span className="muted">–</span>}
                </td>
                <td>{r.style}</td>
                <td>
                  <div className="row">
                    <form action={actAs}>
                      <input type="hidden" name="restaurant" value={r.id} />
                      <button className="btn btn--small" type="submit">Verwaltung öffnen</button>
                    </form>
                    <a className="btn btn--small btn--ghost" href={`/plattform/${r.id}`}>Bearbeiten</a>
                    {r.owner_id && !r.owner_has_pw && (
                      <form action={resendInvite}>
                        <input type="hidden" name="user" value={r.owner_id} />
                        <button className="btn btn--small btn--ghost" type="submit">Einladung erneut</button>
                      </form>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CreateRestaurantForm />
      <ChangePasswordForm hasPassword={s.user.has_password} />
      <form action={logout}>
        <button className="btn btn--ghost" type="submit">Abmelden ({s.user.email})</button>
      </form>
    </main>
  );
}
