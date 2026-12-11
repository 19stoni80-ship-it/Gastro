import 'server-only';
import crypto from 'node:crypto';
import { one, query } from './db';
import { orderBon, testBon, type BonOrder, type Ln } from './receipt';

export type Printer = {
  id: string; restaurant_id: string; name: string; kind: 'star' | 'epson'; token: string; paper: number;
  print_on: 'new' | 'accepted'; copies: number; last_seen: string | null; last_status: string | null; mac: string | null; online: boolean;
};

const COLS = `p.id, p.restaurant_id, p.name, p.kind, p.token, p.paper, p.print_on, p.copies, p.last_seen::text, p.last_status, p.mac,
  coalesce(p.last_seen > now() - interval '2 minutes', false) AS online`;

export const newToken = () => crypto.randomBytes(18).toString('base64url');

export async function printersOf(rid: string) {
  return (await query<Printer>(`SELECT ${COLS} FROM printers p WHERE restaurant_id = $1 ORDER BY created_at`, [rid])).rows;
}

export async function printerByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  return one<Printer & { restaurant: string }>(`SELECT ${COLS}, r.name AS restaurant FROM printers p JOIN restaurants r ON r.id = p.restaurant_id WHERE p.token = $1`, [token]);
}

/** Bestellung für alle passenden Drucker in die Warteschlange stellen. */
export async function queueOrder(rid: string, orderId: string, event: 'new' | 'accepted' | 'manual') {
  await query(
    `INSERT INTO print_jobs (printer_id, order_id) SELECT id, $2 FROM printers WHERE restaurant_id = $1 AND ($3 = 'manual' OR print_on = $3)`,
    [rid, orderId, event]);
}

export async function queueTest(printerId: string) {
  await query(`INSERT INTO print_jobs (printer_id, kind) VALUES ($1, 'test')`, [printerId]);
}

/** Lebenszeichen des Druckers merken. */
export async function touch(p: Printer, status: string, mac?: string | null) {
  await query('UPDATE printers SET last_seen = now(), last_status = $2, mac = coalesce($3, mac) WHERE id = $1', [p.id, status.slice(0, 80), mac ?? null]);
}

/**
 * Nächster Auftrag für diesen Drucker. Ein „gesendeter“ Auftrag ohne Bestätigung wird nach 2 Minuten
 * erneut ausgegeben (Stromausfall, Papierende), nach 5 Versuchen aufgegeben.
 */
export async function nextJob(printerId: string) {
  await query(`UPDATE print_jobs SET status = 'failed', error = coalesce(error, 'keine Bestätigung vom Drucker')
                WHERE printer_id = $1 AND status = 'sent' AND sent_at < now() - interval '2 minutes' AND attempts >= 5`, [printerId]);
  return one<{ id: string; order_id: string | null; kind: string; attempts: number }>(
    `SELECT id, order_id, kind, attempts FROM print_jobs
      WHERE printer_id = $1 AND (status = 'queued' OR (status = 'sent' AND sent_at < now() - interval '2 minutes'))
        AND created_at > now() - interval '1 day'
      ORDER BY created_at LIMIT 1`, [printerId]);
}

export async function markSent(jobId: string) {
  await query(`UPDATE print_jobs SET status = 'sent', sent_at = now(), attempts = attempts + 1 WHERE id = $1`, [jobId]);
}

export async function finish(printerId: string, jobId: string | null, ok: boolean, error?: string) {
  // Ohne Kennung (ältere Firmware): den zuletzt gesendeten Auftrag nehmen.
  const id = jobId ?? (await one<{ id: string }>(`SELECT id FROM print_jobs WHERE printer_id = $1 AND status = 'sent' ORDER BY sent_at DESC LIMIT 1`, [printerId]))?.id;
  if (!id) return;
  await query(
    ok ? `UPDATE print_jobs SET status = 'done', done_at = now(), error = NULL WHERE id = $1 AND printer_id = $2`
       : `UPDATE print_jobs SET status = CASE WHEN attempts >= 5 THEN 'failed' ELSE 'queued' END, error = $3 WHERE id = $1 AND printer_id = $2`,
    ok ? [id, printerId] : [id, printerId, (error ?? 'Druckfehler').slice(0, 120)]);
}

/** Inhalt eines Auftrags als Bon-Zeilen. */
export async function bonFor(job: { order_id: string | null; kind: string; attempts?: number }, p: Printer & { restaurant: string }): Promise<Ln[] | null> {
  if (job.kind === 'test' || !job.order_id) return testBon(p.restaurant, p.name);
  const o = await one<BonOrder & { reprints: number }>(
    `SELECT number, mode, payment, items, subtotal_cents, fee_cents, total_cents, customer,
            to_char(wanted_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS wanted,
            to_char(created_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS created,
            to_char(created_at AT TIME ZONE 'Europe/Vienna', 'YYYY-MM-DD') AS day,
            (SELECT count(*) FROM print_jobs j WHERE j.order_id = o.id AND j.printer_id = $2 AND j.status = 'done')::int AS reprints
       FROM orders o WHERE id = $1`, [job.order_id, p.id]);
  return o ? orderBon(o, p.restaurant, { copy: o.reprints > 0 }) : null;
}

export async function recentJobs(rid: string) {
  return (await query<{ id: string; printer: string; kind: string; status: string; error: string | null; number: number | null; created: string; done: string | null }>(
    `SELECT j.id, p.name AS printer, j.kind, j.status, j.error, o.number,
            to_char(j.created_at AT TIME ZONE 'Europe/Vienna', 'DD.MM. HH24:MI') AS created,
            to_char(j.done_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI:SS') AS done
       FROM print_jobs j JOIN printers p ON p.id = j.printer_id LEFT JOIN orders o ON o.id = j.order_id
      WHERE p.restaurant_id = $1 ORDER BY j.created_at DESC LIMIT 12`, [rid])).rows;
}
