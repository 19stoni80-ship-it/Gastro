import { adminContext } from '@/lib/admin';
import { SECTIONS, sectionOrder } from '@/lib/sections';
import AdminHeader from '@/components/admin/AdminHeader';
import Switch from '@/components/admin/Switch';
import { moveSection, setSectionVisible } from './actions';

export const metadata = { title: 'Seite · Verwaltung' };

export default async function PageSections({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r } = await adminContext();
  const s = r.settings;
  const hidden = new Set(s.hidden_sections ?? []);
  const order = sectionOrder(s.section_order);
  const hint = (key: string) => {
    if (key === 'custom1' || key === 'custom2') {
      const c = s[key];
      if (!c?.title && !c?.text) return 'Noch leer: antippen zum Ausfüllen';
      return `„${c.title || 'Ohne Überschrift'}“${c.until ? ` · bis ${c.until.split('-').reverse().join('.')}` : ''}`;
    }
    if (key === 'about' && !s.about) return 'Noch kein Text: unter Mehr → Angaben eintragen';
    return SECTIONS.find((x) => x.key === key)?.hint ?? '';
  };
  return (
    <>
      <AdminHeader restaurant={r.name} title="Abschnitte der Website" back="/verwaltung/einstellungen" />
      <main className="a-main">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Gespeichert. Die Website zeigt die Änderung sofort.</p>}
        <p className="muted">Reihenfolge der Abschnitte auf Ihrer Website. Schalter aus heißt: ausgeblendet. Oben steht immer der Name mit Foto, unten immer Impressum und Datenschutz.</p>
        {order.map((key, i) => {
          const sec = SECTIONS.find((x) => x.key === key)!;
          const custom = key === 'custom1' || key === 'custom2';
          return (
            <div key={key} style={{ display: 'flex', gap: 6, alignItems: 'stretch' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Switch label={sec.label} hint={hint(key)} initial={!hidden.has(key)} onChange={setSectionVisible.bind(null, key)}
                  href={custom ? `/verwaltung/seite/${key.slice(-1)}` : undefined} />
              </div>
              <form action={moveSection} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <input type="hidden" name="key" value={key} />
                <button className="a-small" style={{ minHeight: 30, padding: '0 8px' }} name="dir" value="up" disabled={i === 0} aria-label={`${sec.label} nach oben`}>▲</button>
                <button className="a-small" style={{ minHeight: 30, padding: '0 8px' }} name="dir" value="down" disabled={i === order.length - 1} aria-label={`${sec.label} nach unten`}>▼</button>
              </form>
            </div>
          );
        })}
        <a className="a-add" href="/verwaltung/seite/1">Eigenen Abschnitt 1 bearbeiten</a>
        <a className="a-add" href="/verwaltung/seite/2">Eigenen Abschnitt 2 bearbeiten</a>
      </main>
    </>
  );
}
