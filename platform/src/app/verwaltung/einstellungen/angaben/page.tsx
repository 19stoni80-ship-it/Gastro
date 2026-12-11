import { adminContext } from '@/lib/admin';
import AdminHeader from '@/components/admin/AdminHeader';
import F from '@/components/admin/Field';
import { saveInfo } from '../actions';

export const metadata = { title: 'Angaben · Verwaltung' };

export default async function Info({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r } = await adminContext();
  const s = r.settings;
  return (
    <>
      <AdminHeader restaurant={r.name} title="Angaben zum Restaurant" back="/verwaltung/einstellungen" />
      <main className="a-main a-main--wide">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Gespeichert. Die Website zeigt die Änderung sofort.</p>}
        {sp.fehler === 'email' && <p className="notice notice--error" role="alert">Die E-Mail-Adresse sieht nicht richtig aus.</p>}
        <form action={saveInfo} className="a-form">
          <div className="a-split">
            <section className="a-panel">
              <h2 className="a-panel__h">Kontakt</h2>
              <F name="street" label="Straße und Hausnummer" value={s.street} />
              <F name="city" label="PLZ und Ort" value={s.city} placeholder="1010 Wien" />
              <F name="phone" label="Telefon" value={s.phone} type="tel" />
              <F name="email" label="E-Mail" value={s.email} type="email" hint="Hierher kommen Reservierungen und Bestellungen." />
            </section>
            <section className="a-panel">
              <h2 className="a-panel__h">Texte auf der Website</h2>
              <F name="kind" label="Art des Lokals (klein über dem Namen)" value={s.kind} placeholder="z. B. Pizzeria · Holzofen" />
              <F name="tagline" label="Kurzer Satz unter dem Namen" value={s.tagline} area />
              <F name="about" label="Über uns (optional)" value={s.about} area hint="Leerzeile = neuer Absatz." />
              <details className="a-more">
                <summary>Texte auf Englisch (optional)</summary>
                <div>
                  <F name="kind_en" label="Art des Lokals" value={s.kind_en} />
                  <F name="tagline_en" label="Kurzer Satz" value={s.tagline_en} area />
                  <F name="about_en" label="Über uns" value={s.about_en} area />
                </div>
              </details>
            </section>
          </div>
          <div className="a-savebar"><button className="btn">Angaben speichern</button></div>
        </form>
      </main>
    </>
  );
}
