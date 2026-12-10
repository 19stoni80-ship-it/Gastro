import 'server-only';
import type pg from 'pg';
import { pool, query } from './db';
import type { Restaurant } from './tenant';
import { toMinutes, viennaNow, weekdayOf, windowsFor, type Hour } from './site';

export type Table = { id: string; seats: number; number: number; online: boolean };

export const durationOf = (r: Restaurant) => r.settings.res_duration_min ?? 120;

export async function tablesOf(rid: string) {
  return (await query<Table>('SELECT id, seats, number, online FROM restaurant_tables WHERE restaurant_id = $1 ORDER BY seats, number', [rid])).rows;
}

/** Größte Gruppe, die online einen Tisch bekommen kann (0 = keine Tische eingetragen). */
export function maxOnlineSeats(tables: Table[]) {
  return Math.max(0, ...tables.filter((t) => t.online).map((t) => t.seats));
}

type Busy = { table_id: string; s: number; e: number }; // Minuten seit Mitternacht des Tages

/** Belegungen eines Tages je Tisch (aktive Reservierungen). */
async function busyOn(rid: string, date: string, db: pg.Pool | pg.PoolClient = pool) {
  const { rows } = await db.query<Busy>(
    `SELECT table_id,
            extract(epoch FROM (starts_at - ($2::date::timestamp AT TIME ZONE 'Europe/Vienna'))) / 60 AS s,
            extract(epoch FROM (ends_at   - ($2::date::timestamp AT TIME ZONE 'Europe/Vienna'))) / 60 AS e
       FROM reservations
      WHERE restaurant_id = $1 AND table_id IS NOT NULL AND status IN ('new', 'confirmed')
        AND starts_at < ($2::date + 1)::timestamp AT TIME ZONE 'Europe/Vienna' + interval '6 hours'
        AND ends_at   > $2::date::timestamp AT TIME ZONE 'Europe/Vienna'`, [rid, date]);
  return rows.map((b) => ({ ...b, s: Number(b.s), e: Number(b.e) }));
}

/** Kleinster freier Tisch für die Gruppe zu Beginn m (Minuten) und Dauer d. */
function pick(tables: Table[], busy: Busy[], guests: number, m: number, d: number, onlineOnly: boolean) {
  return tables
    .filter((t) => t.seats >= guests && (!onlineOnly || t.online))
    .sort((a, b) => a.seats - b.seats || a.number - b.number)
    .find((t) => !busy.some((b) => b.table_id === t.id && b.s < m + d && b.e > m)) ?? null;
}

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Freie Uhrzeiten für Gäste: alle 15 Minuten in den Öffnungszeiten, spätestens 1 Stunde vor Schluss. */
export async function freeTimes(r: Restaurant, hours: Hour[], date: string, guests: number) {
  const tables = await tablesOf(r.id);
  if (r.closed_on === date) return [];
  const busy = await busyOn(r.id, date);
  const now = viennaNow();
  const d = durationOf(r);
  const out: string[] = [];
  for (const [o, c] of windowsFor(hours, weekdayOf(date))) {
    for (let m = Math.ceil(o / 15) * 15; m <= c - 60; m += 15) {
      if (date === now.date && m <= now.minutes + 30) continue;
      if (pick(tables, busy, guests, m, d, true)) out.push(hhmm(m));
    }
  }
  return out;
}

/**
 * Vergibt einen Tisch und legt die Reservierung an – in einer Transaktion mit Sperre,
 * damit zwei Gäste nicht gleichzeitig denselben Tisch bekommen. Gibt null zurück, wenn nichts frei ist
 * (außer withoutTable: dann wird ohne Tisch eingetragen).
 */
export async function bookTable(r: Restaurant, b: {
  date: string; time: string; guests: number; name: string; email: string; phone: string; note: string; lang: string;
  source: 'web' | 'phone'; withoutTable?: boolean;
}) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`tables:${r.id}`]);
    const tables = (await client.query<Table>('SELECT id, seats, number, online FROM restaurant_tables WHERE restaurant_id = $1', [r.id])).rows;
    const d = durationOf(r);
    const table = pick(tables, await busyOn(r.id, b.date, client), b.guests, toMinutes(b.time), d, b.source === 'web');
    if (!table && !b.withoutTable) { await client.query('ROLLBACK'); return null; }
    const res = await client.query<{ id: string }>(
      `INSERT INTO reservations (restaurant_id, starts_at, ends_at, guests, name, email, phone, note, lang, status, table_id, source)
       VALUES ($1, ($2::date + $3::time) AT TIME ZONE 'Europe/Vienna', ($2::date + $3::time) AT TIME ZONE 'Europe/Vienna' + make_interval(mins => $4),
               $5, $6, $7, $8, $9, $10, 'confirmed', $11, $12) RETURNING id`,
      [r.id, b.date, b.time, d, b.guests, b.name, b.email, b.phone, b.note, b.lang, table?.id ?? null, b.source]);
    await client.query('COMMIT');
    return { id: res.rows[0].id, table };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export const tableLabel = (t: { seats: number; number: number } | null) => (t ? `Tisch ${t.number} (${t.seats} Plätze)` : 'ohne Tisch');
