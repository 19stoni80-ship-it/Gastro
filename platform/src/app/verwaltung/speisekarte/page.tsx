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
  const sorting = sp.sortieren === '1';
  const total = dishes.rows.length;
  const off = dishes.rows.filter((d) => !d.available).length;
  return (
    <>
      <AdminHeader restaurant={restaurant.name} title="Speisekarte" sub={`${total} Gerichte in ${cats.rows.length} Kategorien${off ? ` · ${off} ausverkauft` : ''}`}
        actions={<>
          <a className="a-small" href={sorting ? '/verwaltung/speisekarte' : '/verwaltung/speisekarte?sortieren=1'} aria-pressed={sorting}>{sorting ? '✓ Fertig' : '⇅ Reihenfolge'}</a>
          <a className="btn btn--small a-hide-m" href="/verwaltung/speisekarte/neu">+ Neues Gericht</a>
        </>} />
      <main className="a-main a-main--wide">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Gespeichert. Die Website zeigt die Änderung sofort.</p>}
        {sp.geloescht && <p className="notice notice--ok" role="status">Gericht gelöscht.</p>}
        {cats.rows.length > 1 && (
          <nav className="a-chips a-chips--sticky" aria-label="Kategorien">
            {cats.rows.map((c) => <a key={c.id} href={`#k-${c.id}`}>{c.name} <span>{dishes.rows.filter((d) => d.category_id === c.id).length}</span></a>)}
          </nav>
        )}
        <p className="muted small">{sorting ? 'Mit ▲ ▼ verschieben. Danach „Fertig“ tippen.' : 'Preis direkt ändern, Schalter aus = heute ausverkauft. Für alles andere das Gericht antippen.'}</p>
        <div className="a-cats">
        {cats.rows.map((c) => {
          const list = dishes.rows.filter((d) => d.category_id === c.id);
          return (
            <section key={c.id} id={`k-${c.id}`} className="a-cat">
              <div className="a-cat__head">
                <h2>{c.name}</h2>
                <span className="a-cat__n">{list.length}</span>
                <a className="a-cat__add" href={`/verwaltung/speisekarte/neu?kategorie=${c.id}`} aria-label={`+ Gericht zu ${c.name}`}>+ Gericht</a>
              </div>
              {list.length === 0 && <p className="a-empty">Noch keine Gerichte in dieser Kategorie.</p>}
              {list.map((d, di) => (
                <div key={d.id} className="a-dishline">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <DishRow id={d.id} name={(d.number ? d.number + ' ' : '') + d.name} sub={d.description || 'Antippen zum Bearbeiten'} price={price(d.price_cents)} available={d.available} img={d.image_path ? mediaUrl(d.image_path) : null} />
                  </div>
                  {sorting && list.length > 1 && (
                    <form action={moveDish} className="a-updown">
                      <input type="hidden" name="id" value={d.id} />
                      <button className="a-small" name="dir" value="up" disabled={di === 0} aria-label={`${d.name} nach oben`}>▲</button>
                      <button className="a-small" name="dir" value="down" disabled={di === list.length - 1} aria-label={`${d.name} nach unten`}>▼</button>
                    </form>
                  )}
                </div>
              ))}
            </section>
          );
        })}
        </div>

        <details className="a-more" open={sorting}>
          <summary>Kategorien verwalten</summary>
          <div>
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
          </div>
        </details>
        <a className="a-fab" href="/verwaltung/speisekarte/neu" aria-label="Neues Gericht">+</a>
      </main>
    </>
  );
}
