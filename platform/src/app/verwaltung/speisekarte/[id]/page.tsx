import { notFound } from 'next/navigation';
import { adminContext } from '@/lib/admin';
import { one, query } from '@/lib/db';
import { mediaUrl } from '@/lib/site';
import AdminHeader from '@/components/admin/AdminHeader';
import DishForm from '@/components/admin/DishForm';
import { deleteDish } from '../actions';

export const metadata = { title: 'Gericht · Verwaltung' };

export default async function EditDish({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { restaurant, rid } = await adminContext();
  const cats = (await query<{ id: string; name: string }>('SELECT id, name FROM menu_categories WHERE restaurant_id = $1 ORDER BY position, name', [rid])).rows;
  if (id === 'neu') {
    if (!cats.length) notFound();
    return (
      <>
        <AdminHeader restaurant={restaurant.name} title="Neues Gericht" back="/verwaltung/speisekarte" />
        <main className="a-main a-main--wide"><DishForm dish={{ category_id: cats.find((c) => c.id === sp.kategorie)?.id ?? cats[0].id }} categories={cats} /></main>
      </>
    );
  }
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = await one<{
    id: string; name: string; name_en: string | null; description: string; description_en: string | null; price_cents: number; allergens: string;
    vegetarian: boolean; vegan: boolean; spicy: boolean; available: boolean; number: string | null; category_id: string; image_path: string | null;
  }>('SELECT * FROM dishes WHERE id = $1 AND restaurant_id = $2', [id, rid]);
  if (!d) notFound();
  return (
    <>
      <AdminHeader restaurant={restaurant.name} title={d.name} back="/verwaltung/speisekarte" />
      <main className="a-main a-main--wide">
        <DishForm categories={cats} dish={{ ...d, price: (d.price_cents / 100).toFixed(2).replace('.', ','), image_url: d.image_path ? mediaUrl(d.image_path) : null }} />
        <details className="a-more">
          <summary>Gericht löschen</summary>
          <form action={deleteDish}>
            <input type="hidden" name="id" value={d.id} />
            <p className="muted small">Nur für Gerichte, die es nicht mehr gibt. Wenn es nur heute fehlt, lieber den Schalter „Verfügbar“ ausschalten.</p>
            <button className="a-small a-small--danger" style={{ width: '100%', marginTop: 10 }}>Ja, „{d.name}“ endgültig löschen</button>
          </form>
        </details>
      </main>
    </>
  );
}
