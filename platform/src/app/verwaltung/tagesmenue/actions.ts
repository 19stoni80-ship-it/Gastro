'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminContext, field, parsePrice, updateSettings } from '@/lib/admin';
import { pool } from '@/lib/db';
import { addDays, menusBetween, mondayOf, weekDays } from '@/lib/lunch';
import { viennaNow } from '@/lib/site';

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const done = () => { revalidatePath('/verwaltung/tagesmenue'); revalidatePath('/verwaltung'); revalidatePath('/'); revalidatePath('/en'); };

/** Speichert die ganze Woche Mo–Fr auf einmal. Ein Tag ohne Hauptspeise wird gelöscht. */
export async function saveWeek(fd: FormData) {
  const { rid } = await adminContext();
  const week = field(fd, 'week', 10);
  if (!isDate(week)) redirect('/verwaltung/tagesmenue');
  const monday = mondayOf(week);
  const missing: string[] = [];
  let lastPrice: number | null = null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const today = viennaNow().date;
    for (const day of weekDays(monday)) {
      if (day < today) continue; // vergangene Tage stehen nicht im Formular und bleiben unverändert
      const mains = [1, 2, 3].map((i) => field(fd, `${day}_main${i}`, 200)).filter(Boolean);
      const starter = field(fd, `${day}_starter`, 200);
      const dessert = field(fd, `${day}_dessert`, 200);
      const price: number | null = parsePrice(fd.get(`${day}_price`)) ?? lastPrice; // leer = Preis vom Vortag
      if (price !== null) lastPrice = price;
      if (!mains.length) {
        await client.query('DELETE FROM daily_menus WHERE restaurant_id = $1 AND day = $2', [rid, day]);
        continue;
      }
      if (price === null) { missing.push(day); continue; }
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO daily_menus (restaurant_id, day, starter, dessert, price_cents) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (restaurant_id, day) DO UPDATE SET starter = $3, dessert = $4, price_cents = $5 RETURNING id`,
        [rid, day, starter, dessert, price]);
      const id = rows[0].id;
      // Hauptspeisen behalten ihre ID, wenn der Name gleich bleibt (wichtig für offene Warenkörbe).
      const old = (await client.query<{ id: string; name: string }>('SELECT id, name FROM daily_menu_mains WHERE menu_id = $1', [id])).rows;
      const keep = new Set<string>();
      for (const [pos, name] of mains.entries()) {
        const same = old.find((o) => o.name === name && !keep.has(o.id));
        if (same) { keep.add(same.id); await client.query('UPDATE daily_menu_mains SET position = $2 WHERE id = $1', [same.id, pos]); }
        else { const n = await client.query<{ id: string }>('INSERT INTO daily_menu_mains (menu_id, position, name) VALUES ($1, $2, $3) RETURNING id', [id, pos, name]); keep.add(n.rows[0].id); }
      }
      await client.query('DELETE FROM daily_menu_mains WHERE menu_id = $1 AND NOT (id = ANY($2::uuid[]))', [id, [...keep]]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  done();
  redirect(`/verwaltung/tagesmenue?woche=${monday}&${missing.length ? `preis=${missing.join(',')}` : 'gespeichert=1'}`);
}

/** Übernimmt die Vorwoche in die gewählte Woche (überschreibt nur leere Tage). */
export async function copyLastWeek(fd: FormData) {
  const { rid } = await adminContext();
  const week = field(fd, 'week', 10);
  if (!isDate(week)) redirect('/verwaltung/tagesmenue');
  const monday = mondayOf(week);
  const prev = await menusBetween(rid, addDays(monday, -7), addDays(monday, -1));
  const have = new Set((await menusBetween(rid, monday, addDays(monday, 6))).map((m) => m.day));
  let n = 0;
  for (const m of prev) {
    const day = addDays(m.day, 7);
    if (have.has(day) || !m.mains.length) continue;
    const { rows } = await pool.query<{ id: string }>(
      'INSERT INTO daily_menus (restaurant_id, day, starter, dessert, price_cents) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [rid, day, m.starter, m.dessert, m.price_cents]);
    for (const [pos, x] of m.mains.entries()) await pool.query('INSERT INTO daily_menu_mains (menu_id, position, name) VALUES ($1, $2, $3)', [rows[0].id, pos, x.name]);
    n++;
  }
  done();
  redirect(`/verwaltung/tagesmenue?woche=${monday}&kopiert=${n}`);
}

export async function saveLunchSettings(fd: FormData) {
  const { rid } = await adminContext();
  const t = (k: string, d: string) => { const v = field(fd, k, 5); return /^\d{2}:\d{2}$/.test(v) ? v : d; };
  let from = t('lunch_from', '11:00'), to = t('lunch_to', '14:00');
  if (to <= from) [from, to] = ['11:00', '14:00'];
  await updateSettings(rid, { lunch_from: from, lunch_to: to, lunch_week: fd.get('lunch_week') === 'on' });
  done();
  redirect(`/verwaltung/tagesmenue?woche=${field(fd, 'week', 10)}&zeiten=1`);
}
