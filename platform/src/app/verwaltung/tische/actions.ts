'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminContext, updateSettings } from '@/lib/admin';
import { pool } from '@/lib/db';

export async function saveTables(fd: FormData) {
  const { rid } = await adminContext();
  const seats = fd.getAll('seats').map(Number);
  const counts = fd.getAll('count').map(Number);
  const online = fd.getAll('online').map(Number);
  // Gleiche Tischgrößen zusammenfassen.
  const want = new Map<number, { n: number; k: number }>();
  seats.forEach((s, i) => {
    const n = Math.max(0, Math.min(100, Math.floor(counts[i] || 0)));
    if (!Number.isInteger(s) || s < 1 || s > 50 || n === 0) return;
    const cur = want.get(s) ?? { n: 0, k: 0 };
    want.set(s, { n: cur.n + n, k: cur.k + Math.max(0, Math.min(n, Math.floor(online[i] ?? n))) });
  });
  const duration = [60, 90, 120, 150, 180, 240].includes(Number(fd.get('duration'))) ? Number(fd.get('duration')) : 120;

  const client = await pool.connect();
  let blocked = false;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`tables:${rid}`]);
    const { rows } = await client.query<{ id: string; seats: number; booked: boolean }>(
      `SELECT t.id, t.seats, EXISTS (SELECT 1 FROM reservations r WHERE r.table_id = t.id AND r.status IN ('new', 'confirmed') AND r.ends_at > now()) AS booked
         FROM restaurant_tables t WHERE t.restaurant_id = $1 ORDER BY t.seats, t.number`, [rid]);
    const sizes = new Set([...rows.map((r) => r.seats), ...want.keys()]);
    for (const s of sizes) {
      const have = rows.filter((r) => r.seats === s);
      const { n, k } = want.get(s) ?? { n: 0, k: 0 };
      if (have.length > n) {
        // Überzählige Tische entfernen, zuerst die ohne kommende Reservierungen.
        const removable = have.filter((t) => !t.booked).reverse().slice(0, have.length - n);
        if (removable.length < have.length - n) blocked = true;
        for (const t of removable) await client.query('DELETE FROM restaurant_tables WHERE id = $1', [t.id]);
      }
      for (let i = have.length; i < n; i++) {
        await client.query('INSERT INTO restaurant_tables (restaurant_id, seats, number) VALUES ($1, $2, 0)', [rid, s]);
      }
      // Die ersten k Tische dieser Größe sind online buchbar, die übrigen nur telefonisch / für Laufkundschaft.
      await client.query(
        `UPDATE restaurant_tables t SET online = x.rn <= $3
           FROM (SELECT id, row_number() OVER (ORDER BY number = 0, number, id) AS rn FROM restaurant_tables WHERE restaurant_id = $1 AND seats = $2) x
          WHERE t.id = x.id`, [rid, s, k]);
    }
    // Durchnummerieren: Tisch 1, 2, 3 … nach Größe.
    await client.query(
      `UPDATE restaurant_tables t SET number = x.rn
         FROM (SELECT id, row_number() OVER (ORDER BY seats, number = 0, number, id) AS rn FROM restaurant_tables WHERE restaurant_id = $1) x
        WHERE t.id = x.id`, [rid]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  await updateSettings(rid, { res_duration_min: duration });
  revalidatePath('/verwaltung', 'layout'); revalidatePath('/'); revalidatePath('/en');
  redirect(`/verwaltung/tische?gespeichert=1${blocked ? '&hinweis=belegt' : ''}`);
}
