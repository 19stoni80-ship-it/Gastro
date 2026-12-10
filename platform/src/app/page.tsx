import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { restaurantForRequest } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

// Vorläufige Startseite (Schritt 1). Das richtige Design kommt in Schritt 2.
export default async function Home() {
  const r = await restaurantForRequest();
  if (!r) notFound();
  const { rows } = await query<{ category: string; name: string; price_cents: number }>(
    `SELECT c.name AS category, d.name, d.price_cents
       FROM dishes d JOIN menu_categories c ON c.id = d.category_id
      WHERE d.restaurant_id = $1 AND d.available
      ORDER BY c.position, d.position`,
    [r.id],
  );
  return (
    <main className="shell">
      <p className="brand">{r.settings.kind}</p>
      <h1>{r.name}</h1>
      {r.settings.tagline && <p className="muted">{r.settings.tagline}</p>}
      <div className="card">
        <h2 style={{ fontSize: 24 }}>Speisekarte</h2>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          {rows.map((d) => (
            <li key={d.category + d.name}>
              {d.category}: {d.name} – € {(d.price_cents / 100).toFixed(2).replace('.', ',')}
            </li>
          ))}
        </ul>
      </div>
      <p className="muted small">Vorläufige Seite. Das fertige Design folgt.</p>
      <p><a href="/verwaltung">Zur Verwaltung</a></p>
    </main>
  );
}
