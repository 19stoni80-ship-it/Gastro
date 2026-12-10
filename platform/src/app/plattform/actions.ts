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
