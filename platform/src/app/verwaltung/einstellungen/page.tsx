import { adminContext } from '@/lib/admin';
import AdminHeader from '@/components/admin/AdminHeader';

export const metadata = { title: 'Mehr · Verwaltung' };

const I = (d: string) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

const TILES: [string, string, string, string, string][] = [
  // href, Titel, Beschreibung, Icon-Pfad, Farbe
  ['/verwaltung/plan', 'Tagesplan', 'Wer kommt wann an welchen Tisch', 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4', '#2B5D8C'],
  ['/verwaltung/fotos', 'Fotos', 'Bilder hochladen, Titelbild wählen', 'M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', '#8A5300'],
  ['/verwaltung/seite', 'Abschnitte der Website', 'Ein- und ausblenden, Reihenfolge, eigene Abschnitte', 'M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z', '#6B3FA0'],
  ['/verwaltung/einstellungen/aussehen', 'Aussehen', 'Layout, Farben und Stil der Website', 'M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-.8-.8-1.3-.8-2.1 0-.8.7-1.4 1.5-1.4H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8z', '#B3261E'],
  ['/verwaltung/tische', 'Tische', 'Tische eintragen, automatische Vergabe', 'M3 9h18M5 9v10M19 9v10M8 5h8', '#2B5D8C'],
  ['/verwaltung/drucker', 'Bondrucker', 'Bestellungen automatisch ausdrucken', 'M6 9V3h12v6M6 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-2M6 14h12v7H6z', '#2F7D32'],
  ['/verwaltung/statistik', 'Statistik', 'Bestellungen, Umsatz, beliebteste Gerichte', 'M4 20V10M10 20V4M16 20v-7M22 20H2', '#2F7D32'],
  ['/verwaltung/einstellungen/angaben', 'Angaben zum Restaurant', 'Adresse, Telefon, E-Mail, Über uns', 'M3 21h18M5 21V8l7-5 7 5v13M10 21v-6h4v6', '#6B5A50'],
  ['/verwaltung/einstellungen/bestellung', 'Bestellung und Lieferung', 'Liefergebühr, Mindestbestellwert, Zahlung', 'M3 7h11v10H3zM14 10h4l3 3v4h-7zM7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', '#8A5300'],
  ['/verwaltung/einstellungen/konto', 'Ihr Konto', 'Passwort ändern, abmelden', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', '#6B5A50'],
];

export default async function More() {
  const { restaurant: r } = await adminContext();
  return (
    <>
      <AdminHeader restaurant={r.name} title="Mehr" sub="Alles rund um Website und Betrieb" />
      <main className="a-main a-main--wide">
        <div className="a-tiles">
          {TILES.map(([href, title, text, d, color]) => (
            <a key={href} className="a-tile" href={href} style={{ ['--tile' as string]: color }}>
              <span className="a-tile__ic">{I(d)}</span>
              <span className="a-tile__t"><strong>{title}</strong><small>{text}</small></span>
              <span className="a-tile__go" aria-hidden="true">›</span>
            </a>
          ))}
        </div>
      </main>
    </>
  );
}
