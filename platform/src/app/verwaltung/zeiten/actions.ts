'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminContext, field, updateSettings } from '@/lib/admin';
import { pool, query } from '@/lib/db';
import { viennaNow } from '@/lib/site';

const T = /^([01]\d|2[0-3]):[0-5]\d$/;
const refresh = () => { revalidatePath('/verwaltung', 'layout'); revalidatePath('/'); revalidatePath('/en'); };

export async function saveHours(fd: FormData) {
  const { rid } = await adminContext();
  const rows: [number, string, string][] = [];
  for (let d = 0; d < 7; d++) {
    if (fd.get(`open-${d}`) !== 'on') continue;
    for (const k of [1, 2]) {
      const o = field(fd, `o${k}-${d}`, 5), c = field(fd, `c${k}-${d}`, 5);
      if (T.test(o) && T.test(c) && o !== c) rows.push([d, o, c]);
    }
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM opening_hours WHERE restaurant_id = $1', [rid]);
    for (const [d, o, c] of rows) {
      await client.query('INSERT INTO opening_hours (restaurant_id, weekday, opens, closes) VALUES ($1, $2, $3, $4)', [rid, d, o, c]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  await updateSettings(rid, { hours_note: field(fd, 'hours_note', 300), hours_note_en: field(fd, 'hours_note_en', 300) });
  refresh();
  redirect('/verwaltung/zeiten?gespeichert=1');
}

/** „Heute geschlossen“ an/aus. */
export async function setClosedToday(closed: boolean) {
  const { rid } = await adminContext();
  await query('UPDATE restaurants SET closed_on = $2 WHERE id = $1', [rid, closed ? viennaNow().date : null]);
  refresh();
}

/** Einen einzelnen Tag in der Zukunft schließen (z. B. Feiertag) oder aufheben. */
export async function setClosedDay(fd: FormData) {
  const { rid } = await adminContext();
  const d = field(fd, 'date', 10);
  await query('UPDATE restaurants SET closed_on = $2 WHERE id = $1', [rid, /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= viennaNow().date ? d : null]);
  refresh();
}
