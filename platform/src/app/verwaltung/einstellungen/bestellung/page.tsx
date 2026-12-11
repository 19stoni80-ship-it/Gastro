import { adminContext } from '@/lib/admin';
import AdminHeader from '@/components/admin/AdminHeader';
import F from '@/components/admin/Field';
import { saveOptions } from '../actions';

export const metadata = { title: 'Bestellung · Verwaltung' };

const eur = (c?: number) => ((c ?? 0) / 100).toFixed(2).replace('.', ',');

export default async function Ordering({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r } = await adminContext();
  const s = r.settings;
  return (
    <>
      <AdminHeader restaurant={r.name} title="Bestellung und Lieferung" back="/verwaltung/einstellungen" />
      <main className="a-main a-main--wide">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Gespeichert.</p>}
        <form action={saveOptions} className="a-form">
          <div className="a-split">
            <section className="a-panel">
              <h2 className="a-panel__h">Zahlung und Lieferung</h2>
              <label className="a-check"><input type="checkbox" name="card_payment" defaultChecked={s.card_payment !== false} /> Kartenzahlung vor Ort möglich</label>
              <label className="a-check"><input type="checkbox" name="delivery" defaultChecked={!!s.delivery} /> Wir liefern auch</label>
              <div className="grid2">
                <F name="delivery_fee" label="Liefergebühr in Euro" value={eur(s.delivery_fee_cents)} />
                <F name="min_order" label="Mindestbestellwert in Euro" value={eur(s.min_order_cents)} />
              </div>
              <F name="delivery_area" label="Liefergebiet (Text für Gäste)" value={s.delivery_area} placeholder="z. B. Wir liefern im 1. und 7. Bezirk." />
              <F name="delivery_area_en" label="Liefergebiet auf Englisch (optional)" value={s.delivery_area_en} />
            </section>
            <section className="a-panel">
              <h2 className="a-panel__h">Reservierung</h2>
              <F name="max_guests" label="Größte Gruppe für Online-Reservierung" value={String(s.max_guests ?? 10)} type="number" hint="Gilt nur, solange keine Tische eingetragen sind." />
              <p className="muted small">Reservierung oder Bestellung ganz abschalten: unter Mehr → Abschnitte der Website ausblenden. Tische und Belegungsdauer: unter Mehr → Tische.</p>
            </section>
          </div>
          <div className="a-savebar"><button className="btn">Einstellungen speichern</button></div>
        </form>
      </main>
    </>
  );
}
