import { adminContext } from '@/lib/admin';
import { query } from '@/lib/db';
import { formatPrice } from '@/lib/format';
import { viennaNow } from '@/lib/site';
import { addDays } from '@/lib/lunch';
import AdminHeader from '@/components/admin/AdminHeader';

export const metadata = { title: 'Statistik · Verwaltung' };

const PERIODS = [
  { key: 'heute', label: 'Heute' }, { key: '7', label: '7 Tage' }, { key: '30', label: '30 Tage' },
  { key: 'monat', label: 'Dieser Monat' }, { key: 'vormonat', label: 'Letzter Monat' }, { key: 'jahr', label: 'Dieses Jahr' },
] as const;

/** Zeitraum als [von, bis) in Wiener Datum. */
function range(key: string, today: string): [string, string] {
  const [y, m] = today.split('-').map(Number);
  const first = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, '0')}-01`;
  switch (key) {
    case 'heute': return [today, addDays(today, 1)];
    case '30': return [addDays(today, -29), addDays(today, 1)];
    case 'monat': return [first(y, m), m === 12 ? first(y + 1, 1) : first(y, m + 1)];
    case 'vormonat': return [m === 1 ? first(y - 1, 12) : first(y, m - 1), first(y, m)];
    case 'jahr': return [`${y}-01-01`, `${y + 1}-01-01`];
    default: return [addDays(today, -6), addDays(today, 1)];
  }
}

const eur = (c: number) => formatPrice(c, 'de');
const dayLabel = (d: string) => new Intl.DateTimeFormat('de-AT', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));

export default async function Stats({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant, rid } = await adminContext();
  const key = PERIODS.some((p) => p.key === sp.zeitraum) ? sp.zeitraum : '7';
  const [from, to] = range(key, viennaNow().date);
  // Gezählt werden angenommene und erledigte Bestellungen (keine abgelehnten, keine noch offenen).
  const where = `restaurant_id = $1 AND status IN ('accepted', 'done')
    AND (created_at AT TIME ZONE 'Europe/Vienna')::date >= $2::date AND (created_at AT TIME ZONE 'Europe/Vienna')::date < $3::date`;
  const [sum, top, days, res, hours] = await Promise.all([
    query<{ n: number; total: number; delivery: number; card: number }>(
      `SELECT count(*)::int AS n, coalesce(sum(total_cents), 0)::int AS total,
              count(*) FILTER (WHERE mode = 'delivery')::int AS delivery, count(*) FILTER (WHERE payment = 'card')::int AS card
         FROM orders WHERE ${where}`, [rid, from, to]),
    query<{ name: string; qty: number; cents: number }>(
      `SELECT i->>'name' AS name, sum((i->>'qty')::int)::int AS qty, sum((i->>'qty')::int * (i->>'price_cents')::int)::int AS cents
         FROM orders, jsonb_array_elements(items) i WHERE ${where}
        GROUP BY 1 ORDER BY qty DESC, cents DESC LIMIT 10`, [rid, from, to]),
    query<{ day: string; n: number; total: number }>(
      `SELECT to_char((created_at AT TIME ZONE 'Europe/Vienna')::date, 'YYYY-MM-DD') AS day, count(*)::int AS n, sum(total_cents)::int AS total
         FROM orders WHERE ${where} GROUP BY 1 ORDER BY 1`, [rid, from, to]),
    query<{ n: number; guests: number }>(
      `SELECT count(*)::int AS n, coalesce(sum(guests), 0)::int AS guests FROM reservations
        WHERE restaurant_id = $1 AND status <> 'declined'
          AND (starts_at AT TIME ZONE 'Europe/Vienna')::date >= $2::date AND (starts_at AT TIME ZONE 'Europe/Vienna')::date < $3::date`, [rid, from, to]),
    query<{ h: number; n: number }>(
      `SELECT extract(hour FROM coalesce(wanted_at, created_at) AT TIME ZONE 'Europe/Vienna')::int AS h, count(*)::int AS n
         FROM orders WHERE ${where} GROUP BY 1 ORDER BY 1`, [rid, from, to]),
  ]);
  const s = sum.rows[0];
  const maxQty = Math.max(1, ...top.rows.map((r) => r.qty));
  const showDays = key !== 'heute' && key !== 'jahr';
  const dayList: string[] = [];
  if (showDays) for (let d = from; d < to && dayList.length < 31; d = addDays(d, 1)) dayList.push(d);
  const maxDay = Math.max(1, ...days.rows.map((d) => d.total));
  const busiest = [...hours.rows].sort((a, b) => b.n - a.n)[0];

  return (
    <>
      <AdminHeader restaurant={restaurant.name} title="Statistik" back="/verwaltung/einstellungen" />
      <main className="a-main a-main--wide">
        <nav className="a-chips" aria-label="Zeitraum">
          {PERIODS.map((p) => <a key={p.key} href={`/verwaltung/statistik?zeitraum=${p.key}`} aria-current={p.key === key ? 'page' : undefined}>{p.label}</a>)}
        </nav>

        <div className="a-stats">
          <div className="a-stat"><span>Bestellungen</span><strong>{s.n}</strong></div>
          <div className="a-stat"><span>Umsatz online</span><strong>{eur(s.total)}</strong></div>
          <div className="a-stat"><span>Ø pro Bestellung</span><strong>{s.n ? eur(Math.round(s.total / s.n)) : '–'}</strong></div>
          <div className="a-stat"><span>Reservierungen</span><strong>{res.rows[0].n}</strong><small>{res.rows[0].guests} Gäste</small></div>
        </div>
        {s.n > 0 && (
          <p className="muted small">
            {s.n - s.delivery} Abholung, {s.delivery} Lieferung · {s.card} mit Karte, {s.n - s.card} bar
            {busiest ? ` · meiste Bestellungen um ${busiest.h} Uhr` : ''}
          </p>
        )}

        <div className="a-split">
        <section className="a-col">
        <h2>Beliebteste Gerichte</h2>
        {top.rows.length === 0 ? <p className="muted">In diesem Zeitraum gibt es noch keine angenommenen Bestellungen.</p> : (
          <ol className="a-top">
            {top.rows.map((r, i) => (
              <li key={r.name}>
                <span className="a-top__rank">{i + 1}</span>
                <span className="a-top__name">{r.name}<span className="a-top__bar" style={{ width: `${(r.qty / maxQty) * 100}%` }} aria-hidden="true" /></span>
                <span className="a-top__num">{r.qty}×<small>{eur(r.cents)}</small></span>
              </li>
            ))}
          </ol>
        )}

        </section>
        {showDays && (
          <section className="a-col">
            <h2>Umsatz pro Tag</h2>
            <ul className="a-days">
              {dayList.map((d) => {
                const row = days.rows.find((x) => x.day === d);
                return (
                  <li key={d}>
                    <span className="a-days__d">{dayLabel(d)}</span>
                    <span className="a-days__bar"><span style={{ width: `${((row?.total ?? 0) / maxDay) * 100}%` }} /></span>
                    <span className="a-days__v">{row ? eur(row.total) : '–'}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        </div>
        <p className="muted small">Gezählt werden angenommene und erledigte Online-Bestellungen. Umsatz im Lokal und Telefonbestellungen sind nicht dabei.</p>
      </main>
    </>
  );
}
