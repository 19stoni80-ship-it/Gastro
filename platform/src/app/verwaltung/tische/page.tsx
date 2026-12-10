import { adminContext } from '@/lib/admin';
import { tablesOf, durationOf } from '@/lib/tables';
import AdminHeader from '@/components/admin/AdminHeader';
import TablesForm from '@/components/admin/TablesForm';
import { saveTables } from './actions';

export const metadata = { title: 'Tische · Verwaltung' };

export default async function Tables({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r, rid } = await adminContext();
  const tables = await tablesOf(rid);
  const sizes = [...new Set(tables.map((t) => t.seats))].sort((a, b) => a - b);
  const rows = sizes.map((s) => ({ seats: s, count: tables.filter((t) => t.seats === s).length, online: tables.filter((t) => t.seats === s && t.online).length }));
  return (
    <>
      <AdminHeader restaurant={r.name} title="Tische" back="/verwaltung/einstellungen" />
      <main className="a-main">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Tische gespeichert. Reservierungen werden jetzt automatisch vergeben.</p>}
        {sp.hinweis === 'belegt' && <p className="notice notice--info" role="status">Einige Tische haben noch kommende Reservierungen und bleiben deshalb vorerst bestehen.</p>}
        <p className="muted">
          {tables.length
            ? 'Reservierungen über die Website bekommen automatisch den kleinsten passenden freien Tisch und sind sofort bestätigt. Gäste sehen nur freie Uhrzeiten.'
            : 'Tragen Sie Ihre Tische ein. Dann vergibt die Website Tische automatisch und bestätigt Reservierungen sofort. Ohne Tische bestätigen Sie jede Anfrage selbst.'}
        </p>
        <p className="muted small">„online“ = so viele Tische dieser Größe können Gäste über die Website buchen. Den Rest halten Sie für Telefon und Laufkundschaft frei.</p>
        <form action={saveTables} className="a-form">
          <TablesForm rows={rows} duration={durationOf(r)} />
        </form>
        {tables.length > 0 && <p className="muted small">Alle Tische entfernen und speichern schaltet die automatische Vergabe wieder ab.</p>}
      </main>
    </>
  );
}
