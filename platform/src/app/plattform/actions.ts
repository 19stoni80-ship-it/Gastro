'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { pool } from '@/lib/db';
import { appUrl, createLoginToken, normalizeEmail, requireSuperadmin, setActingRestaurant } from '@/lib/auth';
import { sendMail } from '@/lib/mail';

export type PlatformState = { error?: string; ok?: string } | undefined;

const STYLES = ['pizzeria', 'taverne', 'gasthaus', 'asia', 'modern'];

export async function createRestaurant(_: PlatformState, form: FormData): Promise<PlatformState> {
  await requireSuperadmin();
  const name = String(form.get('name') || '').trim();
  const slug = String(form.get('slug') || '').trim().toLowerCase();
  const style = String(form.get('style') || 'pizzeria');
  const domain = String(form.get('domain') || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const ownerEmail = normalizeEmail(String(form.get('owner') || ''));

  if (!name) return { error: 'Bitte einen Namen eingeben.' };
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) return { error: 'Kurzname: nur Kleinbuchstaben, Ziffern und Bindestriche (z. B. bella-vista).' };
  if (!STYLES.includes(style)) return { error: 'Unbekannter Stil.' };
  if (domain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return { error: 'Die Domain sieht nicht richtig aus (z. B. www.bella-vista.at).' };
  if (ownerEmail && !ownerEmail.includes('@')) return { error: 'Die E-Mail-Adresse des Wirts sieht nicht richtig aus.' };

  const client = await pool.connect();
  let ownerId: string | null = null;
  try {
    await client.query('BEGIN');
    const r = await client.query('INSERT INTO restaurants (slug, name, style) VALUES ($1, $2, $3) RETURNING id', [slug, name, style]);
    const id = r.rows[0].id as string;
    if (domain) await client.query('INSERT INTO domains (host, restaurant_id) VALUES ($1, $2)', [domain, id]);
    if (ownerEmail) {
      const u = await client.query(
        `INSERT INTO users (email, role, restaurant_id) VALUES ($1, 'owner', $2) RETURNING id`, [ownerEmail, id]);
      ownerId = u.rows[0].id;
    }
    await client.query('COMMIT');
  } catch (e: unknown) {
    await client.query('ROLLBACK');
    const msg = e instanceof Error ? e.message : '';
    if (msg.includes('restaurants_slug_key')) return { error: 'Diesen Kurznamen gibt es schon.' };
    if (msg.includes('domains_pkey')) return { error: 'Diese Domain ist schon einem Restaurant zugeordnet.' };
    if (msg.includes('users_email_key')) return { error: 'Diese E-Mail-Adresse hat schon ein Konto.' };
    throw e;
  } finally {
    client.release();
  }

  if (ownerId) {
    await sendInvite(ownerId, ownerEmail, name);
  }
  revalidatePath('/plattform');
  return { ok: `„${name}“ ist angelegt.` + (ownerId ? ` Die Einladung ging an ${ownerEmail}.` : '') };
}

async function sendInvite(userId: string, email: string, restaurantName: string) {
  const { token } = await createLoginToken(userId, 'reset');
  await sendMail({
    to: email,
    subject: `Ihre Verwaltung für ${restaurantName}`,
    text:
      `Hallo,\n\nfür ${restaurantName} ist jetzt eine eigene Verwaltung eingerichtet. ` +
      `Damit ändern Sie Speisekarte, Öffnungszeiten und Fotos und bearbeiten Reservierungen und Bestellungen.\n\n` +
      `Legen Sie hier Ihr Passwort fest:\n${appUrl('/login/neues-passwort?token=' + token)}\n\n` +
      `Der Link gilt 60 Minuten. Danach können Sie sich jederzeit unter ${appUrl('/login')} anmelden, ` +
      `mit Passwort oder mit einem Link per E-Mail.`,
  });
}

export async function resendInvite(form: FormData) {
  await requireSuperadmin();
  const userId = String(form.get('user') || '');
  const r = await pool.query(
    `SELECT u.email, r.name FROM users u JOIN restaurants r ON r.id = u.restaurant_id WHERE u.id = $1`, [userId]);
  if (r.rowCount) await sendInvite(userId, r.rows[0].email, r.rows[0].name);
  revalidatePath('/plattform');
}

export async function actAs(form: FormData) {
  await requireSuperadmin();
  const id = String(form.get('restaurant') || '');
  const r = await pool.query('SELECT 1 FROM restaurants WHERE id = $1', [id]);
  if (!r.rowCount) redirect('/plattform');
  await setActingRestaurant(id);
  redirect('/verwaltung');
}

/* ---------- Restaurant bearbeiten ---------- */

const rid = (form: FormData) => {
  const id = String(form.get('restaurant') || '');
  if (!/^[0-9a-f-]{36}$/.test(id)) redirect('/plattform');
  return id;
};
const back = (id: string, q: string) => redirect(`/plattform/${id}?${q}`);

export async function updateRestaurant(form: FormData) {
  await requireSuperadmin();
  const id = rid(form);
  const name = String(form.get('name') || '').trim().slice(0, 120);
  const style = String(form.get('style') || '');
  if (!name || !STYLES.includes(style)) back(id, 'fehler=angaben');
  await pool.query(
    `UPDATE restaurants SET name = $2, style = $3, settings = settings || jsonb_build_object('english', $4::boolean) WHERE id = $1`,
    [id, name, style, form.get('english') === 'on']);
  revalidatePath('/', 'layout');
  back(id, 'gespeichert=1');
}

export async function addDomain(form: FormData) {
  await requireSuperadmin();
  const id = rid(form);
  const host = String(form.get('host') || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) back(id, 'fehler=domain');
  const r = await pool.query('INSERT INTO domains (host, restaurant_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [host, id]);
  back(id, r.rowCount ? 'gespeichert=1' : 'fehler=domainvergeben');
}

export async function removeDomain(form: FormData) {
  await requireSuperadmin();
  const id = rid(form);
  await pool.query('DELETE FROM domains WHERE host = $1 AND restaurant_id = $2', [String(form.get('host')), id]);
  back(id, 'gespeichert=1');
}

export async function addOwner(form: FormData) {
  await requireSuperadmin();
  const id = rid(form);
  const email = normalizeEmail(String(form.get('email') || ''));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) back(id, 'fehler=email');
  const r = await pool.query(
    `INSERT INTO users (email, role, restaurant_id) VALUES ($1, 'owner', $2) ON CONFLICT DO NOTHING RETURNING id, (SELECT name FROM restaurants WHERE id = $2) AS rname`,
    [email, id]);
  if (!r.rowCount) back(id, 'fehler=emailvergeben');
  await sendInvite(r.rows[0].id, email, r.rows[0].rname);
  back(id, 'eingeladen=1');
}

export async function removeOwner(form: FormData) {
  await requireSuperadmin();
  const id = rid(form);
  await pool.query(`DELETE FROM users WHERE id = $1 AND restaurant_id = $2 AND role = 'owner'`, [String(form.get('user')), id]);
  back(id, 'gespeichert=1');
}
