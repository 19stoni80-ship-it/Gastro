import { NextResponse } from 'next/server';
import { requireRestaurantSession } from '@/lib/auth';
import { one } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Kleiner Abruf für die Verwaltung: offene Anfragen und die neueste Bestellung/Reservierung (für Ton und Hinweis). */
export async function GET() {
  const { restaurantId: rid } = await requireRestaurantSession();
  const r = await one<{ open: number; last: string | null; kind: string | null; label: string | null }>(
    `WITH latest AS (
       SELECT created_at, 'order' AS kind, 'Bestellung Nr. ' || number || ' · ' || (customer->>'name') AS label FROM orders WHERE restaurant_id = $1
       UNION ALL
       SELECT created_at, 'res', guests || ' Pers. · ' || to_char(starts_at AT TIME ZONE 'Europe/Vienna', 'DD.MM. HH24:MI') || ' · ' || name FROM reservations WHERE restaurant_id = $1 AND source = 'web'
       ORDER BY created_at DESC LIMIT 1)
     SELECT (SELECT count(*) FROM orders WHERE restaurant_id = $1 AND status = 'new')::int
          + (SELECT count(*) FROM reservations WHERE restaurant_id = $1 AND status = 'new' AND starts_at > now())::int AS open,
            (SELECT created_at::text FROM latest) AS last, (SELECT kind FROM latest) AS kind, (SELECT label FROM latest) AS label`, [rid]);
  return NextResponse.json(r, { headers: { 'Cache-Control': 'no-store' } });
}
