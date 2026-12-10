import { adminContext } from '@/lib/admin';
import { query } from '@/lib/db';
import { mediaUrl } from '@/lib/site';
import AdminHeader from '@/components/admin/AdminHeader';
import DishRow from '@/components/admin/DishRow';
import { addCategory, deleteCategory, moveCategory, moveDish, renameCategory } from './actions';

export const metadata = { title: 'Speisekarte · Verwaltung' };

const price = (c: number) => (c / 100).toFixed(2).replace('.', ',');

export default async function MenuAdmin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant, rid } = await adminContext();
  const [cats, dishes] = await Promise.all([
    query<{ id: string; name: string; name_en: string | null }>('SELECT id, name, name_en FROM menu_categories WHERE restaurant_id = $1 ORDER BY position, name', [rid]),
    query<{ id: string; category_id: string; name: string; description: string; price_cents: number; available: boolean; number: string | null; image_path: string | null }>(
      'SELECT id, category_id, name, description, price_cents, available, number, image_path FROM dishes WHERE restaurant_id = $1 ORDER BY position, name', [rid]),
  ]);
  return (
    <>
      <AdminHeader restaurant={restaurant.name} title="Speisekarte" />
      <main className="a-main">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Gespeichert. Die Website zeigt die Änderung sofort.</p>}
        {sp.geloescht && <p className="notice notice--ok" role="status">Gericht gelöscht.</p>}
        <p className="muted">Preis antippen zum Ändern. Schalter aus heißt: heute ausverkauft. Für alles andere das Gericht antippen.</p>
        {cats.rows.map((c) => {
          const list = dishes.rows.filter((d) => d.category_id === c.id);
          return (
            <section key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2>{c.name}</h2>
              {list.map((d, di) => (
                <div key={d.id} style={{ display: 'flex', gap: 6, alignItems: 'stretch' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <DishRow id={d.id} name={(d.number ? d.number + ' ' : '') + d.name} sub={d.description || 'Antippen zum Bearbeiten'} price={price(d.price_cents)} available={d.available} img={d.image_path ? mediaUrl(d.image_path) : null} />
                  </div>
                  {list.length > 1 && (
                    <form action={moveDish} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <input type="hidden" name="id" value={d.id} />
                      <button className="a-small" style={{ minHeight: 30, padding: '0 8px' }} name="dir" value="up" disabled={di === 0} aria-label={`${d.name} nach oben`}>▲</button>
                      <button className="a-small" style={{ minHeight: 30, padding: '0 8px' }} name="dir" value="down" disabled={di === list.length - 1} aria-label={`${d.name} nach unten`}>▼</button>
                    </form>
                  )}
                </div>
              ))}
              <a className="a-add" href={`/verwaltung/speisekarte/neu?kategorie=${c.id}`}>+ Gericht zu {c.name}</a>
            </section>
          );
        })}

        <h2>Kategorien</h2>
        <p className="muted small">Reihenfolge und Namen der Abschnitte auf der Speisekarte. Leere Kategorien lassen sich löschen.</p>
        {cats.rows.map((c, i) => {
          const empty = !dishes.rows.some((d) => d.category_id === c.id);
          return (
            <details key={c.id} className="a-more">
              <summary>{c.name}</summary>
              <div>
                <form action={renameCategory} className="a-form">
                  <input type="hidden" name="id" value={c.id} />
                  <div className="field"><label htmlFor={`cn-${c.id}`}>Name</label><input id={`cn-${c.id}`} name="name" defaultValue={c.name} required /></div>
                  <div className="field"><label htmlFor={`ce-${c.id}`}>Name auf Englisch (optional)</label><input id={`ce-${c.id}`} name="name_en" defaultValue={c.name_en ?? ''} /></div>
                  <button className="a-small">Namen speichern</button>
                </form>
                <form action={moveCategory} className="a-btns">
                  <input type="hidden" name="id" value={c.id} />
                  <button className="a-small" name="dir" value="up" disabled={i === 0}>▲ Nach oben</button>
                  <button className="a-small" name="dir" value="down" disabled={i === cats.rows.length - 1}>▼ Nach unten</button>
                </form>
                {empty && (
                  <form action={deleteCategory}>
                    <input type="hidden" name="id" value={c.id} />
                    <button className="a-small a-small--danger" style={{ width: '100%' }}>Kategorie „{c.name}“ löschen</button>
                  </form>
                )}
              </div>
            </details>
          );
        })}
        <form action={addCategory} className="a-card a-form">
          <div className="field"><label htmlFor="newcat">Neue Kategorie</label><input id="newcat" name="name" placeholder="z. B. Salate" required /></div>
          <button className="a-small">+ Kategorie anlegen</button>
        </form>
      </main>
    </>
  );
}
