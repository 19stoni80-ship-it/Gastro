import { notFound } from 'next/navigation';
import { requireSuperadmin } from '@/lib/auth';
import { one, query } from '@/lib/db';
import { PRESETS } from '@/lib/site';
import { actAs, addDomain, addOwner, removeDomain, removeOwner, resendInvite, updateRestaurant } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Restaurant bearbeiten · Plattform' };

const MSG: Record<string, string> = {
  angaben: 'Bitte Name und Stil angeben.', domain: 'Die Domain sieht nicht richtig aus (z. B. www.bella-vista.at).',
  domainvergeben: 'Diese Domain gehört schon zu einem Restaurant.', email: 'Die E-Mail-Adresse sieht nicht richtig aus.',
  emailvergeben: 'Diese E-Mail-Adresse hat schon ein Konto.',
};

export default async function EditRestaurant({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  await requireSuperadmin();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const r = await one<{ id: string; name: string; slug: string; style: string; english: boolean }>(
    `SELECT id, name, slug, style, coalesce((settings->>'english')::boolean, true) AS english FROM restaurants WHERE id = $1`, [id]);
  if (!r) notFound();
  const [domains, owners] = await Promise.all([
    query<{ host: string }>('SELECT host FROM domains WHERE restaurant_id = $1 ORDER BY host', [id]),
    query<{ id: string; email: string; has_pw: boolean }>(
      `SELECT id, email, password_hash IS NOT NULL AS has_pw FROM users WHERE restaurant_id = $1 AND role = 'owner' ORDER BY created_at`, [id]),
  ]);
  const hidden = <input type="hidden" name="restaurant" value={r.id} />;
  return (
    <main className="shell shell--wide">
      <p className="brand"><a href="/plattform">‹ Alle Restaurants</a></p>
      <h1 style={{ fontSize: 34 }}>{r.name}</h1>
      {sp.gespeichert && <p className="notice notice--ok" role="status">Gespeichert.</p>}
      {sp.eingeladen && <p className="notice notice--ok" role="status">Einladung verschickt.</p>}
      {sp.fehler && <p className="notice notice--error" role="alert">{MSG[sp.fehler] ?? 'Das hat nicht geklappt.'}</p>}

      <form action={actAs} className="row">
        {hidden}
        <button className="btn">Verwaltung dieses Restaurants öffnen</button>
      </form>

      <form action={updateRestaurant} className="card">
        {hidden}
        <h2 style={{ fontSize: 22 }}>Name und Aussehen</h2>
        <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" defaultValue={r.name} required /></div>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend style={{ fontWeight: 600, fontSize: 15, marginBottom: 8 }}>Stil</legend>
          <div className="grid2">
            {Object.entries(PRESETS).map(([key, p]) => (
              <label key={key} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 10, border: '1px solid var(--line)', borderRadius: 12, cursor: 'pointer', background: p.bg, color: p.ink }}>
                <input type="radio" name="style" value={key} defaultChecked={r.style === key} />
                <span style={{ width: 22, height: 22, borderRadius: '50%', background: p.accent, flexShrink: 0 }} aria-hidden="true" />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="row" style={{ fontWeight: 600 }}><input type="checkbox" name="english" defaultChecked={r.english} style={{ width: 22, height: 22 }} /> Englische Seite anbieten</label>
        <button className="btn">Speichern</button>
      </form>

      <div className="card">
        <h2 style={{ fontSize: 22 }}>Domains</h2>
        <p className="muted small">Unter diesen Adressen erscheint die Website. Beim Domain-Anbieter muss ein A-Eintrag auf den Server zeigen.</p>
        {domains.rows.length ? (
          <table className="list"><tbody>
            {domains.rows.map((d) => (
              <tr key={d.host}>
                <td><a href={`https://${d.host}`} target="_blank" rel="noreferrer">{d.host}</a></td>
                <td style={{ textAlign: 'right' }}>
                  <form action={removeDomain}>{hidden}<input type="hidden" name="host" value={d.host} /><button className="btn btn--small btn--ghost">Entfernen</button></form>
                </td>
              </tr>
            ))}
          </tbody></table>
        ) : <p className="muted">Noch keine Domain.</p>}
        <form action={addDomain} className="row">
          {hidden}
          <div className="field" style={{ flex: 1, minWidth: 220 }}><label htmlFor="host">Domain hinzufügen</label><input id="host" name="host" placeholder="www.bella-vista.at" /></div>
          <button className="btn btn--small" style={{ alignSelf: 'flex-end', minHeight: 52 }}>Hinzufügen</button>
        </form>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 22 }}>Zugänge für Wirte</h2>
        {owners.rows.length ? (
          <table className="list"><tbody>
            {owners.rows.map((u) => (
              <tr key={u.id}>
                <td>{u.email}<br /><span className="muted small">{u.has_pw ? 'Passwort gesetzt' : 'noch kein Passwort'}</span></td>
                <td style={{ textAlign: 'right' }}>
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    {!u.has_pw && <form action={resendInvite}><input type="hidden" name="user" value={u.id} /><button className="btn btn--small btn--ghost">Einladung erneut</button></form>}
                    <form action={removeOwner}>{hidden}<input type="hidden" name="user" value={u.id} /><button className="btn btn--small btn--ghost">Zugang löschen</button></form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody></table>
        ) : <p className="muted">Noch kein Zugang.</p>}
        <form action={addOwner} className="row">
          {hidden}
          <div className="field" style={{ flex: 1, minWidth: 220 }}><label htmlFor="email">Weiteren Wirt einladen</label><input id="email" name="email" type="email" placeholder="name@restaurant.at" /></div>
          <button className="btn btn--small" style={{ alignSelf: 'flex-end', minHeight: 52 }}>Einladen</button>
        </form>
      </div>
      <p className="muted small">Kurzname: {r.slug}</p>
    </main>
  );
}
