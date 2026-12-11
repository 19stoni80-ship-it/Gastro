import { adminContext } from '@/lib/admin';
import { query } from '@/lib/db';
import { formatPrice } from '@/lib/format';
import { viennaNow } from '@/lib/site';
import { menusBetween } from '@/lib/lunch';
import AdminHeader from '@/components/admin/AdminHeader';
import AlertsToggle from '@/components/admin/AlertsToggle';
import { orderStatus, reservationStatus } from './actions';
import { reprintOrder } from './drucker/actions';

export const metadata = { title: 'Heute · Verwaltung' };

type Order = {
  id: string; number: number; mode: 'pickup' | 'delivery'; status: string; total_cents: number; payment: string;
  items: { name: string; qty: number; number: string | null; price_cents?: number }[];
  customer: { name: string; phone: string; street?: string; city?: string; note?: string };
  wanted: string | null; created: string; day: string; print: string | null;
};
type Res = { id: string; status: string; guests: number; name: string; phone: string; note: string; day: string; time: string; today: boolean; tnum: number | null; tseats: number | null; source: string };

const eur = (c: number) => formatPrice(c, 'de');
const dayLabel = (d: string) => new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d + 'T12:00:00Z'));

const PHONE_IC = 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z';
const PIN_IC = 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z';
const NOTE_IC = 'M4 4h16v12H8l-4 4z';
const Ic = ({ d }: { d: string }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, '')}`;

const PRINT: Record<string, string> = { queued: 'Bon wartet auf Drucker', sent: 'Bon wird gedruckt', done: 'Bon gedruckt', failed: 'Bon nicht gedruckt' };

function OrderCard({ o, printing }: { o: Order; printing: boolean }) {
  const isNew = o.status === 'new';
  const delivery = o.mode === 'delivery';
  return (
    <article className={'a-tk a-tk--order' + (isNew ? ' is-new' : '')} aria-label={`Bestellung Nr. ${o.number}`}>
      <header className="a-tk__head">
        <span className={'a-chip ' + (delivery ? 'a-chip--blue' : 'a-chip--amber')}>{delivery ? '🛵 Lieferung' : '🛍️ Abholung'}</span>
        {isNew ? <span className="a-chip a-chip--new">Neu</span> : <span className="a-chip a-chip--ok">In Arbeit</span>}
        <span className="a-tk__meta">Nr. {o.number} · {o.created} Uhr</span>
      </header>
      <div className="a-tk__when">{o.wanted ? <><small>Gewünscht</small>{o.wanted} Uhr</> : <><small>Gewünscht</small>So bald wie möglich</>}</div>
      <ul className="a-lines">
        {o.items.map((i, k) => (
          <li key={k}><span className="a-qty">{i.qty}×</span><span className="a-lines__n">{i.number && <span className="a-lines__no">Nr. {i.number}</span>}{i.name}</span>{i.price_cents != null && <span className="a-lines__p">{eur(i.qty * i.price_cents)}</span>}</li>
        ))}
      </ul>
      <div className="a-tk__total"><span className="a-chip">{o.payment === 'card' ? '💳 Karte' : '💶 Bar'}</span><strong>{eur(o.total_cents)}</strong></div>
      <div className="a-who">
        <p><strong>{o.customer.name}</strong></p>
        <p><Ic d={PHONE_IC} /><a href={tel(o.customer.phone)}>{o.customer.phone}</a></p>
        {delivery && <p><Ic d={PIN_IC} /><a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${o.customer.street}, ${o.customer.city}`)}`} target="_blank" rel="noopener noreferrer">{o.customer.street}, {o.customer.city}</a></p>}
        {o.customer.note && <p className="a-who__note"><Ic d={NOTE_IC} />„{o.customer.note}“</p>}
      </div>
      {isNew ? (
        <form action={orderStatus} className="a-tk__act">
          <input type="hidden" name="id" value={o.id} />
          <label className="a-eta"><span>Fertig in</span>
            <select name="minutes" defaultValue={delivery ? '45' : '20'}>
              {[10, 15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} Min.</option>)}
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
          <button className="a-yes" name="step" value="done">{delivery ? '✓ Geliefert' : '✓ Abgeholt'}</button>
          <button className="a-no" name="step" value="cancel">Stornieren</button>
        </form>
      )}
      {printing && (
        <form action={reprintOrder} className="a-tk__print">
          <input type="hidden" name="id" value={o.id} />
          <span className={o.print === 'failed' ? 'is-bad' : ''}>🖨 {o.print ? PRINT[o.print] ?? o.print : 'noch nicht gedruckt'}</span>
          <button className="a-small">{o.print ? 'Nochmal drucken' : 'Bon drucken'}</button>
        </form>
      )}
    </article>
  );
}

function ResCard({ r }: { r: Res }) {
  const isNew = r.status === 'new';
  return (
    <article className={'a-tk a-tk--res' + (isNew ? ' is-new' : '')} aria-label={`Reservierung ${r.name}`}>
      <div className="a-res">
        <div className="a-res__time"><strong>{r.time}</strong><small>Uhr</small></div>
        <div className="a-res__body">
          <p className="a-res__name">{r.name} <span className="a-res__guests">{r.guests} {r.guests === 1 ? 'Person' : 'Pers.'}</span></p>
          <p className="a-res__chips">
            {isNew && <span className="a-chip a-chip--new">Neue Anfrage</span>}
            {r.tnum && <span className="a-chip a-chip--blue">Tisch {r.tnum} · {r.tseats} Pl.</span>}
            {r.source === 'phone' && <span className="a-chip">☎ Telefon</span>}
            {!isNew && <span className="a-chip a-chip--ok">✓ Bestätigt</span>}
          </p>
          {r.phone && <p className="a-res__line"><Ic d={PHONE_IC} /><a href={tel(r.phone)}>{r.phone}</a></p>}
          {r.note && <p className="a-res__line a-who__note"><Ic d={NOTE_IC} />„{r.note}“</p>}
        </div>
      </div>
      {isNew ? (
        <form action={reservationStatus} className="a-btns">
          <input type="hidden" name="id" value={r.id} />
          <button className="a-yes" name="step" value="confirm">Bestätigen</button>
          <button className="a-no" name="step" value="decline">Absagen</button>
        </form>
      ) : (
        <details className="a-res__more">
          <summary>Absagen …</summary>
          <form action={reservationStatus}>
            <input type="hidden" name="id" value={r.id} />
            <button className="a-small a-small--danger" name="step" value="decline">Ja, absagen{r.source === 'web' ? ' (Gast bekommt Mail)' : ''}</button>
          </form>
        </details>
      )}
    </article>
  );
}

export default async function Today() {
  const { restaurant, rid } = await adminContext();
  const lunchP = menusBetween(rid, viennaNow().date, viennaNow().date).then((m) => m[0] ?? null);
  const [orders, res, done, printers] = await Promise.all([
    query<Order>(
      `SELECT id, number, mode, status, total_cents, payment, items, customer,
              to_char(wanted_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS wanted,
              to_char(created_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS created,
              to_char(created_at AT TIME ZONE 'Europe/Vienna', 'YYYY-MM-DD') AS day,
              (SELECT j.status FROM print_jobs j WHERE j.order_id = orders.id ORDER BY j.created_at DESC LIMIT 1) AS print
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
    query<{ n: number }>('SELECT count(*)::int AS n FROM printers WHERE restaurant_id = $1', [rid]),
  ]);
  const printing = printers.rows[0].n > 0;
  const lunch = await lunchP;
  const newOrders = orders.rows.filter((o) => o.status === 'new');
  const activeOrders = orders.rows.filter((o) => o.status !== 'new');
  const newRes = res.rows.filter((r) => r.status === 'new');
  const confirmed = res.rows.filter((r) => r.status !== 'new');
  const openCount = newOrders.length + newRes.length;

  const now = viennaNow();
  const closed = restaurant.closed_on === now.date;
  const todayRes = res.rows.filter((r) => r.today && r.status !== 'declined');
  const guestsToday = todayRes.reduce((n, r) => n + r.guests, 0);
  const byDay = new Map<string, Res[]>();
  for (const r of confirmed) byDay.set(r.day, [...(byDay.get(r.day) ?? []), r]);
  const showLunch = !restaurant.settings.hidden_sections?.includes('lunch');

  return (
    <>
      <AdminHeader restaurant={restaurant.name} title="Heute" sub={dayLabel(now.date)} />
      <main className="a-main a-today">
        <div className="a-kpis">
          <div className={'a-kpi' + (openCount ? ' a-kpi--hot' : '')}><span>Offen</span><strong>{openCount}</strong><small>{openCount ? 'warten auf Sie' : 'alles erledigt'}</small></div>
          <div className="a-kpi"><span>Bestellungen</span><strong>{done.rows[0].n + activeOrders.length}</strong><small>heute angenommen</small></div>
          <div className="a-kpi"><span>Umsatz</span><strong>{eur(done.rows[0].sum)}</strong><small>heute erledigt</small></div>
          <div className="a-kpi"><span>Reservierungen</span><strong>{todayRes.length}</strong><small>heute, {guestsToday} Gäste</small></div>
        </div>
        <div className="a-strip">
          <AlertsToggle />
          {closed && <p className="a-hint">Heute ist auf der Website „geschlossen“ eingestellt. Ändern unter Zeiten.</p>}
          {showLunch && (
            <a className="a-lunchcard" href="/verwaltung/tagesmenue">
              <span className="a-lunchcard__ic" aria-hidden="true">🍽️</span>
              <span className="a-lunchcard__t">
                <small>Tagesmenü heute</small>
                {lunch ? <><strong>{lunch.mains.map((m) => m.name).join(' · ')}</strong>{lunch.starter && <span className="muted small">mit {lunch.starter}{lunch.dessert ? ` und ${lunch.dessert}` : ''}</span>}</>
                  : <strong className="a-lunchcard__empty">Noch nichts eingetragen</strong>}
              </span>
              <span className="a-lunchcard__go" aria-hidden="true">›</span>
            </a>
          )}
        </div>

        <div className="a-cols">
          <section className="a-col" aria-labelledby="h-orders">
            <h2 id="h-orders" className="a-sec"><span>Bestellungen</span>{newOrders.length + activeOrders.length > 0 && <span className="a-count">{newOrders.length + activeOrders.length}</span>}</h2>
            {newOrders.map((o) => <OrderCard key={o.id} o={o} printing={printing} />)}
            {activeOrders.map((o) => <OrderCard key={o.id} o={o} printing={printing} />)}
            {newOrders.length + activeOrders.length === 0 && <p className="a-empty"><span aria-hidden="true">✓</span> Keine offenen Bestellungen. Neue erscheinen hier von selbst.</p>}
          </section>

          <section className="a-col" aria-labelledby="h-res">
            <h2 id="h-res" className="a-sec"><span>Reservierungen</span>{newRes.length > 0 && <span className="a-count">{newRes.length}</span>}</h2>
            <div className="a-btns a-btns--tight">
              <a className="a-small" href="/verwaltung/plan">📋 Tagesplan</a>
              <a className="a-small" href="/verwaltung/reservierung">+ Eintragen</a>
            </div>
            {newRes.map((r) => <ResCard key={r.id} r={r} />)}
            {[...byDay.entries()].map(([day, list]) => (
              <div key={day} className="a-dayblock">
                <h3 className="a-dayhead">{list[0].today ? 'Heute' : dayLabel(day)}<span>{list.length} · {list.reduce((n, r) => n + r.guests, 0)} Gäste</span></h3>
                {list.map((r) => <ResCard key={r.id} r={r} />)}
              </div>
            ))}
            {confirmed.length === 0 && newRes.length === 0 && <p className="a-empty">Keine Reservierungen in den nächsten 7 Tagen.</p>}
          </section>
        </div>
      </main>
    </>
  );
}
