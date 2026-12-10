import { notFound } from 'next/navigation';
import { adminContext } from '@/lib/admin';
import { mediaUrl } from '@/lib/site';
import AdminHeader from '@/components/admin/AdminHeader';
import { saveCustom } from '../actions';

export const metadata = { title: 'Eigener Abschnitt · Verwaltung' };

export default async function EditCustom({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: Promise<Record<string, string>> }) {
  const { n } = await params;
  const sp = await searchParams;
  if (n !== '1' && n !== '2') notFound();
  const { restaurant: r } = await adminContext();
  const c = r.settings[`custom${n}` as 'custom1' | 'custom2'] ?? {};
  const F = ({ name, label, area, value, placeholder, type }: { name: string; label: string; area?: boolean; value?: string; placeholder?: string; type?: string }) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {area ? <textarea id={name} name={name} rows={6} defaultValue={value ?? ''} placeholder={placeholder} />
        : <input id={name} name={name} type={type} defaultValue={value ?? ''} placeholder={placeholder} />}
    </div>
  );
  return (
    <>
      <AdminHeader restaurant={r.name} title={`Eigener Abschnitt ${n}`} back="/verwaltung/seite" />
      <main className="a-main">
        {sp.fehler === 'bild' && <p className="notice notice--error" role="alert">Das Bild konnte nicht gelesen werden. Bitte ein JPG oder PNG wählen.</p>}
        <p className="muted">Zum Beispiel Mittagsmenü, Events, Gutscheine oder Catering. Ein- und ausblenden und verschieben unter „Seite“.</p>
        <form action={saveCustom} className="a-card a-form">
          <input type="hidden" name="n" value={n} />
          <F name="title" label="Überschrift" value={c.title} placeholder="z. B. Mittagsmenü" />
          <F name="text" label="Text (Leerzeile = neuer Absatz)" value={c.text} area placeholder={'Montag bis Freitag, 11:30 bis 14:00\nSuppe und Hauptspeise um 11,90 €'} />
          <details className="a-more" open={!!c.image}>
            <summary>Foto (optional)</summary>
            <div>
              {c.image && <img src={mediaUrl(c.image)} alt="" style={{ width: '100%', maxWidth: 260, borderRadius: 10 }} />}
              <input type="file" name="image" accept="image/*" aria-label="Foto auswählen" />
              {c.image && <label className="a-check"><input type="checkbox" name="remove_image" /> Foto entfernen</label>}
            </div>
          </details>
          <details className="a-more" open={!!c.button_label}>
            <summary>Knopf (optional)</summary>
            <div>
              <F name="button_label" label="Beschriftung" value={c.button_label} placeholder="z. B. Jetzt anrufen" />
              <F name="button_url" label="Ziel: Telefonnummer, Webseite oder E-Mail" value={c.button_url} placeholder="z. B. +43 1 234 56 78 oder www.beispiel.at" />
            </div>
          </details>
          <F name="until" label="Anzeigen bis (optional, danach von selbst ausgeblendet)" value={c.until} type="date" />
          <details className="a-more">
            <summary>Auf Englisch (optional)</summary>
            <div>
              <F name="title_en" label="Überschrift auf Englisch" value={c.title_en} />
              <F name="text_en" label="Text auf Englisch" value={c.text_en} area />
              <F name="button_label_en" label="Knopf-Beschriftung auf Englisch" value={c.button_label_en} />
            </div>
          </details>
          <button className="btn btn--block">Speichern</button>
        </form>
      </main>
    </>
  );
}
