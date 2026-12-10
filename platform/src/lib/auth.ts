import 'server-only';
import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { one, query } from './db';

export const SESSION_COOKIE = 'gp_session';
const SESSION_DAYS = 30;
const LOGIN_LINK_MINUTES = 15;
const RESET_LINK_MINUTES = 60;

export type User = {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'superadmin';
  restaurant_id: string | null;
  has_password: boolean;
};

export type SessionInfo = { user: User; restaurantId: string | null; actingAs: boolean };

const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('base64url');

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function findUserByEmail(email: string) {
  return one<User & { password_hash: string | null }>(
    `SELECT id, email, name, role, restaurant_id, password_hash, password_hash IS NOT NULL AS has_password
       FROM users WHERE email = $1`,
    [normalizeEmail(email)],
  );
}

/* ---------- Sitzungen ---------- */

export async function createSession(userId: string) {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [sha256(token), userId, expires]);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionInfo | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await one<User & { acting_restaurant_id: string | null }>(
    `SELECT u.id, u.email, u.name, u.role, u.restaurant_id, u.password_hash IS NOT NULL AS has_password,
            s.acting_restaurant_id
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  if (!row) return null;
  const { acting_restaurant_id, ...user } = row;
  const restaurantId = user.role === 'superadmin' ? acting_restaurant_id : user.restaurant_id;
  return { user, restaurantId, actingAs: user.role === 'superadmin' && !!acting_restaurant_id };
}

export async function setActingRestaurant(restaurantId: string | null) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return;
  await query('UPDATE sessions SET acting_restaurant_id = $1 WHERE token_hash = $2', [restaurantId, sha256(token)]);
}

/** Für Seiten der Verwaltung: angemeldet und einem Restaurant zugeordnet. */
export async function requireRestaurantSession(): Promise<SessionInfo & { restaurantId: string }> {
  const s = await getSession();
  if (!s) redirect('/login');
  if (!s.restaurantId) redirect(s.user.role === 'superadmin' ? '/plattform' : '/login');
  return s as SessionInfo & { restaurantId: string };
}

export async function requireSuperadmin(): Promise<SessionInfo> {
  const s = await getSession();
  if (!s) redirect('/login');
  if (s.user.role !== 'superadmin') redirect('/verwaltung');
  return s;
}

/* ---------- Einmal-Links (Login per Mail, Passwort zurücksetzen) ---------- */

export async function createLoginToken(userId: string, purpose: 'login' | 'reset') {
  const token = newToken();
  const minutes = purpose === 'login' ? LOGIN_LINK_MINUTES : RESET_LINK_MINUTES;
  // Ältere, noch offene Links derselben Art werden ungültig.
  await query(`UPDATE login_tokens SET used_at = now() WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL`, [userId, purpose]);
  await query(
    `INSERT INTO login_tokens (token_hash, user_id, purpose, expires_at) VALUES ($1, $2, $3, now() + ($4 || ' minutes')::interval)`,
    [sha256(token), userId, purpose, String(minutes)],
  );
  return { token, minutes };
}

/** Prüft einen Link, ohne ihn zu verbrauchen (für die Bestätigungsseite). */
export async function peekLoginToken(token: string, purpose: 'login' | 'reset') {
  return one<{ user_id: string; email: string }>(
    `SELECT t.user_id, u.email FROM login_tokens t JOIN users u ON u.id = t.user_id
      WHERE t.token_hash = $1 AND t.purpose = $2 AND t.used_at IS NULL AND t.expires_at > now()`,
    [sha256(token), purpose],
  );
}

/** Verbraucht einen Link genau einmal. */
export async function consumeLoginToken(token: string, purpose: 'login' | 'reset') {
  return one<{ user_id: string }>(
    `UPDATE login_tokens SET used_at = now()
      WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now()
      RETURNING user_id`,
    [sha256(token), purpose],
  );
}

/* ---------- Schutz gegen Durchprobieren ---------- */

export async function clientIp() {
  const h = await headers();
  return (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || 'unknown').trim();
}

/** true = zu viele Versuche. Zählt jeden Aufruf mit. */
export async function tooManyAttempts(key: string, max: number, minutes = 15) {
  await query(`DELETE FROM auth_attempts WHERE at < now() - interval '1 day'`);
  const r = await one<{ n: string }>(
    `SELECT count(*) AS n FROM auth_attempts WHERE key = $1 AND at > now() - ($2 || ' minutes')::interval`,
    [key, String(minutes)],
  );
  await query('INSERT INTO auth_attempts (key) VALUES ($1)', [key]);
  return Number(r?.n ?? 0) >= max;
}

export async function clearAttempts(key: string) {
  await query('DELETE FROM auth_attempts WHERE key = $1', [key]);
}

export function appUrl(path: string) {
  const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  return base + path;
}
