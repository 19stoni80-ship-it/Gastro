import { adminContext } from '@/lib/admin';
import AdminHeader from '@/components/admin/AdminHeader';
import { ChangePasswordForm } from '@/components/SimpleForms';
import { logout } from '@/app/login/actions';
import { saveInfo, saveLook, saveOptions } from './actions';
import LookPicker from '@/components/admin/LookPicker';
import { FONT_STACKS, PRESETS } from '@/lib/site';

export const metadata = { title: 'Mehr · Verwaltung' };

const eur = (c?: number) => ((c ?? 0) / 100).toFixed(2).replace('.', ',');

function F({ name, label, value, area, placeholder, type }: { name: string; label: string; value?: string; area?: boolean; placeholder?: string; type?: string }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {area
        ? <textarea id={name} name={name} defaultValue={value ?? ''} placeholder={placeholder} rows={4} />
        : <input id={name} name={name} type={type} defaultValue={value ?? ''} placeholder={placeholder} />}
    </div>
  );
}

export default async function More({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { session, restaurant: r } = await adminContext();
  const s = r.settings;
  return (
    <>
      <AdminHeader restaurant={r.name} title="Mehr" />
      <main className="a-main">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Gespeichert. Die Website zeigt die Änderung sofort.</p>}
        {sp.fehler === 'farbe' && <p className="notice notice--error" role="alert">Die Akzentfarbe ist auf diesem Hintergrund schlecht zu sehen. Bitte eine andere wählen.</p>}
        {sp.fehler === 'email' && <p className="notice notice--error" role="alert">Die E-Mail-Adresse sieht nicht richtig aus.</p>}

        <a className="a-item" href="/verwaltung/seite" style={{ textDecoration: 'none' }}>
          <span className="a-item__t"><span className="a-item__n">Abschnitte der Website ›</span><small>Ein- und ausblenden, Reihenfolge, 2 eigene Abschnitte</small></span>
        </a>

        <a className="a-item" href="/verwaltung/statistik" style={{ textDecoration: 'none' }}>
          <span className="a-item__t"><span className="a-item__n">Statistik ›</span><small>Bestellungen, Umsatz, beliebteste Gerichte</small></span>
        </a>

        <a className="a-item" href="/verwaltung/tische" style={{ textDecoration: 'none' }}>
          <span className="a-item__t"><span className="a-item__n">Tische und Reservierung ›</span><small>Tische eintragen, dann vergibt die Website sie automatisch</small></span>
        </a>

        <h2>Angaben zum Restaurant</h2>
        <form action={saveInfo} className="a-card a-form">
          <F name="kind" label="Art des Lokals (klein über dem Namen)" value={s.kind} placeholder="z. B. Pizzeria · Holzofen" />
          <F name="tagline" label="Kurzer Satz unter dem Namen" value={s.tagline} area />
          <F name="street" label="Straße und Hausnummer" value={s.street} />
          <F name="city" label="PLZ und Ort" value={s.city} placeholder="1010 Wien" />
          <F name="phone" label="Telefon" value={s.phone} type="tel" />
          <F name="email" label="E-Mail (bekommt Reservierungen und Bestellungen)" value={s.email} type="email" />
          <F name="about" label="Über uns (optional, Leerzeile = neuer Absatz)" value={s.about} area />
          <details className="a-more">
            <summary>Texte auf Englisch (optional)</summary>
            <div>
              <F name="kind_en" label="Art des Lokals" value={s.kind_en} />
              <F name="tagline_en" label="Kurzer Satz" value={s.tagline_en} area />
              <F name="about_en" label="Über uns" value={s.about_en} area />
            </div>
          </details>
          <button className="btn btn--block">Angaben speichern</button>
        </form>

        <h2 id="aussehen">Aussehen der Website</h2>
        <form action={saveLook} className="a-card a-form">
          <LookPicker name={r.name} style={r.style} accent={s.accent ?? ''} bg={s.bg ?? ''} layout={s.layout ?? 'bild'}
            presets={Object.entries(PRESETS).map(([key, p]) => ({ key, label: p.label, bg: p.bg, surface: p.surface, ink: p.ink, muted: p.muted, accent: p.accent, accentInk: p.accentInk, font: FONT_STACKS[p.font] }))} />
        </form>

        <h2>Reservierung und Bestellung</h2>
        <form action={saveOptions} className="a-card a-form">
          <p className="muted small">Reservierung oder Bestellung ganz abschalten: unter „Abschnitte der Website“ ausblenden.</p>
          <F name="max_guests" label="Größte Gruppe, die online reservieren kann (nur ohne eingetragene Tische)" value={String(s.max_guests ?? 10)} type="number" />
          <label className="a-check"><input type="checkbox" name="card_payment" defaultChecked={s.card_payment !== false} /> Kartenzahlung vor Ort möglich</label>
          <label className="a-check"><input type="checkbox" name="delivery" defaultChecked={!!s.delivery} /> Wir liefern auch</label>
          <div className="grid2">
            <F name="delivery_fee" label="Liefergebühr in Euro" value={eur(s.delivery_fee_cents)} />
            <F name="min_order" label="Mindestbestellwert in Euro" value={eur(s.min_order_cents)} />
          </div>
          <F name="delivery_area" label="Liefergebiet (Text für Gäste)" value={s.delivery_area} placeholder="z. B. Wir liefern im 1. und 7. Bezirk." />
          <F name="delivery_area_en" label="Liefergebiet auf Englisch (optional)" value={s.delivery_area_en} />
          <button className="btn btn--block">Einstellungen speichern</button>
        </form>

        <h2>Ihr Konto</h2>
        <p className="muted">Angemeldet als <strong style={{ color: 'var(--ink)' }}>{session.user.email}</strong></p>
        {!session.actingAs && <ChangePasswordForm hasPassword={session.user.has_password} />}
        <form action={logout}>
          <button className="btn btn--ghost btn--block" type="submit">Abmelden</button>
        </form>
      </main>
    </>
  );
}
