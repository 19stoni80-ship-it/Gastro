import { adminContext } from '@/lib/admin';
import { query } from '@/lib/db';
import { formatPrice } from '@/lib/format';
import { viennaNow } from '@/lib/site';
import { menusBetween } from '@/lib/lunch';
import AdminHeader from '@/components/admin/AdminHeader';
import AlertsToggle from '@/components/admin/AlertsToggle';
import { orderStatus, reservationStatus } from './actions';

export const metadata = { title: 'Heute · Verwaltung' };

type Order = {
  id: string; number: number; mode: 'pickup' | 'delivery'; status: string; total_cents: number; payment: string;
  items: { name: string; qty: number; number: string | null }[];
  customer: { name: string; phone: string; street?: string; city?: string; note?: string };
  wanted: string | null; created: string; day: string;
};
type Res = { id: string; status: string; guests: number; name: string; phone: string; note: string; day: string; time: string; today: boolean; tnum: number | null; tseats: number | null; source: string };

const eur = (c: number) => formatPrice(c, 'de');
const dayLabel = (d: string) => new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d + 'T12:00:00Z'));

function OrderCard({ o }: { o: Order }) {
  const isNew = o.status === 'new';
  return (
    <div className={'a-card' + (isNew ? ' a-card--new' : '')}>
      <div className="a-row">
        <span className="a-kind" style={{ color: isNew ? 'var(--accent)' : 'var(--muted)' }}>
          {isNew ? 'Neue Bestellung' : 'In Arbeit'} · {o.mode === 'delivery' ? 'Lieferung' : 'Abholung'}
        </span>
        <span className="muted small">Nr. {o.number} · {o.created}</span>
      </div>
      <div className="a-big">{o.wanted ? `Für ${o.wanted} Uhr` : 'So bald wie möglich'}</div>
      <ul className="a-items">
        {o.items.map((i, k) => <li key={k}><span>{i.qty} × {i.number ? `${i.number} ` : ''}{i.name}</span></li>)}
      </ul>
      <p className="muted">
        {o.customer.name} · <a href={`tel:${o.customer.phone.replace(/[^\d+]/g, '')}`}>{o.customer.phone}</a>
        {o.mode === 'delivery' && <><br />{o.customer.street}, {o.customer.city}</>}
        {o.customer.note && <><br />„{o.customer.note}“</>}
      </p>
      <p className="a-status">{eur(o.total_cents)} · {o.payment === 'card' ? 'Karte' : 'Bar'}</p>
      {isNew ? (
        <form action={orderStatus} className="a-form" style={{ gap: 10 }}>
          <input type="hidden" name="id" value={o.id} />
          <label className="field">
            <span className="small" style={{ fontWeight: 600 }}>Fertig in etwa</span>
            <select name="minutes" defaultValue={o.mode === 'delivery' ? '45' : '20'}>
              {[10, 15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} Minuten</option>)}
            </select>
          </label>
          <div className="a-btns">
            <button className="a-yes" name="step" value="accept">Annehmen</button>
            <button className="a-no" name="step" value="cancel">Ablehnen</button>
          </div>
        </form>
      ) : (
        <form action={orderStatus} className="a-btns">
          <input type="hidden" name="id" value={o.id} />
          <button className="a-yes" name="step" value="done">{o.mode === 'delivery' ? 'Geliefert' : 'Abgeholt'}</button>
          <button className="a-no" name="step" value="cancel">Stornieren</button>
        </form>
      )}
    </div>
  );
}

function ResCard({ r }: { r: Res }) {
  const isNew = r.status === 'new';
  return (
    <div className={'a-card' + (isNew ? ' a-card--new' : '')}>
      <div className="a-row">
        <span className="a-kind" style={{ color: isNew ? 'var(--accent)' : 'var(--muted)' }}>{isNew ? 'Neue Reservierung' : 'Reservierung'}</span>
        <span className="muted small">{r.today ? 'Heute' : dayLabel(r.day)}</span>
      </div>
      <div className="a-big">{r.time} Uhr · {r.guests} {r.guests === 1 ? 'Person' : 'Personen'}</div>
      {r.tnum && <p className="a-status">Tisch {r.tnum} ({r.tseats} Plätze){r.source === 'phone' ? ' · Telefon' : ''}</p>}
      <p className="muted">
        {r.name}{r.phone && <> · <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`}>{r.phone}</a></>}
        {r.note && <><br />„{r.note}“</>}
      </p>
      {isNew ? (
        <form action={reservationStatus} className="a-btns">
          <input type="hidden" name="id" value={r.id} />
          <button className="a-yes" name="step" value="confirm">Bestätigen</button>
          <button className="a-no" name="step" value="decline">Absagen</button>
        </form>
      ) : (
        <div className="a-row">
          <p className="a-status a-status--ok">✓ Bestätigt</p>
          <details>
            <summary className="small" style={{ cursor: 'pointer', minHeight: 32, display: 'flex', alignItems: 'center' }}>Absagen …</summary>
            <form action={reservationStatus} style={{ marginTop: 6 }}>
              <input type="hidden" name="id" value={r.id} />
              <button className="a-small a-small--danger" name="step" value="decline">Ja, absagen{r.source === 'web' ? ' (Gast bekommt Mail)' : ''}</button>
            </form>
          </details>
        </div>
      )}
    </div>
  );
}

export default async function Today() {
  const { restaurant, rid } = await adminContext();
  const lunchP = menusBetween(rid, viennaNow().date, viennaNow().date).then((m) => m[0] ?? null);
  const [orders, res, done] = await Promise.all([
    query<Order>(
      `SELECT id, number, mode, status, total_cents, payment, items, customer,
              to_char(wanted_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS wanted,
              to_char(created_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS created,
              to_char(created_at AT TIME ZONE 'Europe/Vienna', 'YYYY-MM-DD') AS day
         FROM orders WHERE restaurant_id = $1 AND (status = 'new' OR (status = 'accepted' AND created_at > now() - interval '18 hours'))
        ORDER BY status = 'new' DESC, coalesce(wanted_at, created_at)`, [rid]),
    query<Res>(
      `SELECT res.id, status, guests, name, phone, note, source, t.number AS tnum, t.seats AS tseats,
              to_char(starts_at AT TIME ZONE 'Europe/Vienna', 'YYYY-MM-DD') AS day,
              to_char(starts_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS time,
              (starts_at AT TIME ZONE 'Europe/Vienna')::date = (now() AT TIME ZONE 'Europe/Vienna')::date AS today
         FROM reservations res LEFT JOIN restaurant_tables t ON t.id = res.table_id
        WHERE res.restaurant_id = $1 AND starts_at > now() - interval '2 hours'
          AND (status = 'new' OR (status = 'confirmed' AND (starts_at AT TIME ZONE 'Europe/Vienna')::date <= (now() AT TIME ZONE 'Europe/Vienna')::date + 7))
        ORDER BY status = 'new' DESC, starts_at`, [rid]),
    query<{ n: number; sum: number }>(
      `SELECT count(*)::int AS n, coalesce(sum(total_cents), 0)::int AS sum FROM orders
        WHERE restaurant_id = $1 AND status = 'done' AND (created_at AT TIME ZONE 'Europe/Vienna')::date = (now() AT TIME ZONE 'Europe/Vienna')::date`, [rid]),
  ]);
  const lunch = await lunchP;
  const newOrders = orders.rows.filter((o) => o.status === 'new');
  const activeOrders = orders.rows.filter((o) => o.status !== 'new');
  const newRes = res.rows.filter((r) => r.status === 'new');
  const confirmed = res.rows.filter((r) => r.status !== 'new');
  const openCount = newOrders.length + newRes.length;

  return (
    <>
      <AdminHeader restaurant={restaurant.name} title="Heute" />
      <main className="a-main">
        <p className="muted">
          {openCount === 0 ? 'Alles erledigt. Neues erscheint hier von selbst.' : `${openCount} ${openCount === 1 ? 'Anfrage wartet' : 'Anfragen warten'} auf Sie.`}
        </p>
        <AlertsToggle />
        {restaurant.closed_on === viennaNow().date && <p className="a-hint">Heute ist auf der Website „geschlossen“ eingestellt. Ändern unter Zeiten.</p>}
        {!restaurant.settings.hidden_sections?.includes('lunch') && <a className="a-card a-today-lunch" href="/verwaltung/tagesmenue" style={{ textDecoration: 'none', color: 'inherit' }}>
          <span className="a-kind" style={{ color: 'var(--muted)' }}>Tagesmenü heute</span>
          {lunch ? <span><strong>{lunch.mains.map((m) => m.name).join(' · ')}</strong>{lunch.starter ? <><br /><span className="muted small">mit {lunch.starter}{lunch.dessert ? ` und ${lunch.dessert}` : ''}</span></> : null}</span>
            : <span className="muted">Noch nichts eingetragen. <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Jetzt eintragen ›</span></span>}
        </a>}
        {newOrders.map((o) => <OrderCard key={o.id} o={o} />)}
        {newRes.map((r) => <ResCard key={r.id} r={r} />)}
        {activeOrders.length > 0 && <h2>Bestellungen in Arbeit</h2>}
        {activeOrders.map((o) => <OrderCard key={o.id} o={o} />)}
        <h2>Reservierungen der nächsten 7 Tage</h2>
        <div className="a-btns">
          <a className="a-small" href="/verwaltung/plan">Tagesplan</a>
          <a className="a-small" href="/verwaltung/reservierung">+ Reservierung eintragen</a>
        </div>
        {confirmed.length ? confirmed.map((r) => <ResCard key={r.id} r={r} />) : <p className="a-empty">Noch keine bestätigten Reservierungen.</p>}
        {done.rows[0].n > 0 && <p className="muted small">Heute erledigt: {done.rows[0].n} Bestellungen, {eur(done.rows[0].sum)}.</p>}
      </main>
    </>
  );
}
