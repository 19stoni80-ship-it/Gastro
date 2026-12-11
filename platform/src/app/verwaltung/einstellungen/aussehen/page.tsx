import { adminContext } from '@/lib/admin';
import AdminHeader from '@/components/admin/AdminHeader';
import LookPicker from '@/components/admin/LookPicker';
import { FONT_STACKS, PRESETS } from '@/lib/site';
import { saveLook } from '../actions';

export const metadata = { title: 'Aussehen · Verwaltung' };

export default async function Look({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r } = await adminContext();
  const s = r.settings;
  return (
    <>
      <AdminHeader restaurant={r.name} title="Aussehen der Website" back="/verwaltung/einstellungen" />
      <main className="a-main a-main--wide">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Gespeichert. Die Website zeigt die Änderung sofort.</p>}
        {sp.fehler === 'farbe' && <p className="notice notice--error" role="alert">Die Akzentfarbe ist auf diesem Hintergrund schlecht zu sehen. Bitte eine andere wählen.</p>}
        <form action={saveLook} className="a-panel a-form">
          <LookPicker name={r.name} style={r.style} accent={s.accent ?? ''} bg={s.bg ?? ''} layout={s.layout ?? 'bild'}
            presets={Object.entries(PRESETS).map(([key, p]) => ({ key, label: p.label, bg: p.bg, surface: p.surface, ink: p.ink, muted: p.muted, accent: p.accent, accentInk: p.accentInk, font: FONT_STACKS[p.font] }))} />
        </form>
      </main>
    </>
  );
}
