import 'server-only';
import { query } from './db';
import type { Restaurant } from './tenant';
import { toMinutes, viennaNow } from './site';

export type LunchMain = { id: string; name: string };
export type LunchMenu = { id: string; day: string; starter: string; dessert: string; price_cents: number; mains: LunchMain[] };

export const lunchFrom = (r: Restaurant) => r.settings.lunch_from || '11:00';
export const lunchTo = (r: Restaurant) => r.settings.lunch_to || '14:00';

/** Datum plus n Tage (YYYY-MM-DD, ohne Zeitzonen-Fallen). */
export function addDays(date: string, n: number) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Montag der Woche, in der das Datum liegt. */
export function mondayOf(date: string) {
  const wd = (new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7;
  return addDays(date, -wd);
}

export const weekDays = (monday: string) => [0, 1, 2, 3, 4].map((i) => addDays(monday, i));

export async function menusBetween(rid: string, from: string, to: string): Promise<LunchMenu[]> {
  const { rows } = await query<LunchMenu>(
    `SELECT m.id, m.day::text AS day, m.starter, m.dessert, m.price_cents,
            coalesce(json_agg(json_build_object('id', x.id, 'name', x.name) ORDER BY x.position) FILTER (WHERE x.id IS NOT NULL), '[]') AS mains
       FROM daily_menus m LEFT JOIN daily_menu_mains x ON x.menu_id = m.id
      WHERE m.restaurant_id = $1 AND m.day BETWEEN $2 AND $3
      GROUP BY m.id ORDER BY m.day`, [rid, from, to]);
  return rows;
}

/** Tagesmenü für die Website: heute (bis Ende der Mittagszeit) und die restliche Woche. */
export async function lunchForSite(r: Restaurant) {
  const now = viennaNow();
  const monday = mondayOf(now.date);
  const week = await menusBetween(r.id, monday, addDays(monday, 6));
  const over = now.minutes >= toMinutes(lunchTo(r));
  const today = r.closed_on === now.date || over ? null : week.find((m) => m.day === now.date && m.mains.length) ?? null;
  const orderableNow = !!today && now.minutes >= toMinutes(lunchFrom(r)) - 120; // Vorbestellen ab 2 Stunden vorher
  return { today, week: week.filter((m) => m.mains.length), from: lunchFrom(r), to: lunchTo(r), orderableNow };
}
