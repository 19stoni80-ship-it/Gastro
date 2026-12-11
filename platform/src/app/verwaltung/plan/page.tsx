import { adminContext } from '@/lib/admin';
import { query } from '@/lib/db';
import { viennaNow } from '@/lib/site';
import { tablesOf } from '@/lib/tables';
import AdminHeader from '@/components/admin/AdminHeader';

export const metadata = { title: 'Tagesplan · Verwaltung' };

const shift = (d: string, n: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export default async function Plan({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r, rid } = await adminContext();
  const today = viennaNow().date;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.tag ?? '') ? sp.tag : today;
  const [tables, res] = await Promise.all([
    tablesOf(rid),
    query<{ id: string; table_id: string | null; name: string; guests: number; phone: string; note: string; source: string; von: string; bis: string | null }>(
      `SELECT id, table_id, name, guests, phone, note, source,
              to_char(starts_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS von, to_char(ends_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS bis
         FROM reservations
        WHERE restaurant_id = $1 AND status IN ('new', 'confirmed')
          AND (starts_at AT TIME ZONE 'Europe/Vienna')::date = $2::date
        ORDER BY starts_at`, [rid, day]),
  ]);
  const label = new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(day + 'T12:00:00Z'));
  const guests = res.rows.reduce((s, x) => s + x.guests, 0);
  const groups = [...tables.map((t) => ({ key: t.id, title: `Tisch ${t.number} · ${t.seats} Plätze${t.online ? '' : ' · nur telefonisch'}`, list: res.rows.filter((x) => x.table_id === t.id) })),
    { key: 'ohne', title: 'Ohne Tisch', list: res.rows.filter((x) => !x.table_id) }].filter((g) => g.key !== 'ohne' || g.list.length);
  return (
    <>
      <AdminHeader restaurant={r.name} title="Tagesplan" sub={`${res.rows.length} Reservierungen · ${guests} Gäste`}
        actions={<a className="btn btn--small" href="/verwaltung/reservierung">+ Eintragen</a>} />
      <main className="a-main a-main--wide">
        {sp.eingetragen && <p className="notice notice--ok" role="status">Reservierung eingetragen.</p>}
        <nav className="a-weeknav" aria-label="Tag wählen">
          <a className="a-small" href={`/verwaltung/plan?tag=${shift(day, -1)}`} aria-label="Vorheriger Tag">‹</a>
          <strong>{day === today ? `Heute · ${label}` : label}</strong>
          <a className="a-small" href={`/verwaltung/plan?tag=${shift(day, 1)}`} aria-label="Nächster Tag">›</a>
        </nav>
        {tables.length === 0 && <p className="a-hint">Noch keine Tische eingetragen. Unter Mehr → Tische.</p>}
        <div className="a-tables">
          {groups.map((g) => (
            <section key={g.key} className={'a-tablecard' + (g.list.length ? ' is-busy' : '')}>
              <h2 className="a-tablecard__h">{g.title}</h2>
              {g.list.length === 0 ? <p className="a-tablecard__free">frei</p> : g.list.map((x) => (
                <div key={x.id} className="a-slot">
                  <span className="a-slot__t">{x.von}{x.bis ? `–${x.bis}` : ''}</span>
                  <span className="a-slot__n">{x.name} <span className="muted">· {x.guests} P.{x.source === 'phone' ? ' · ☎' : ''}</span>{x.note ? <small>„{x.note}“</small> : null}</span>
                </div>
              ))}
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
