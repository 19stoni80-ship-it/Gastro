import { adminContext } from '@/lib/admin';
import { one } from '@/lib/db';
import AdminNav from '@/components/admin/AdminNav';
import { backToPlatform } from './actions';
import './admin.css';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { session, restaurant, rid } = await adminContext();
  const open = await one<{ n: number }>(
    `SELECT (SELECT count(*) FROM orders WHERE restaurant_id = $1 AND status = 'new')::int
          + (SELECT count(*) FROM reservations WHERE restaurant_id = $1 AND status = 'new' AND starts_at > now())::int AS n`, [rid]);
  return (
    <div className="a-app">
      {session.actingAs && (
        <form action={backToPlatform} className="a-acting">
          <span>Ansicht als Plattform-Admin</span>
          <button className="a-small" type="submit">Zurück zur Plattform</button>
        </form>
      )}
      {children}
      <AdminNav open={open?.n ?? 0} restaurant={restaurant.name} />
    </div>
  );
}
