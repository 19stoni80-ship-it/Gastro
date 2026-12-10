'use server';

import { redirect } from 'next/navigation';
import { query } from '@/lib/db';
import {
  appUrl, clearAttempts, clientIp, consumeLoginToken, createLoginToken, createSession,
  destroySession, findUserByEmail, getSession, normalizeEmail, tooManyAttempts,
} from '@/lib/auth';
import { hashPassword, passwordProblem, verifyPassword } from '@/lib/password';
import { sendMail } from '@/lib/mail';

export type FormState = { error?: string; ok?: string; email?: string } | undefined;

const NEUTRAL_LINK_MSG =
  'Wenn die Adresse bei uns hinterlegt ist, ist jetzt eine E-Mail mit einem Anmelde-Link unterwegs. Der Link gilt 15 Minuten.';
const NEUTRAL_RESET_MSG =
  'Wenn die Adresse bei uns hinterlegt ist, ist jetzt eine E-Mail zum Zurücksetzen unterwegs. Der Link gilt 60 Minuten.';

function landing(role: string) {
  return role === 'superadmin' ? '/plattform' : '/verwaltung';
}

export async function loginWithPassword(_: FormState, form: FormData): Promise<FormState> {
  const email = normalizeEmail(String(form.get('email') || ''));
  const password = String(form.get('password') || '');
  if (!email || !password) return { error: 'Bitte E-Mail-Adresse und Passwort eingeben.', email };

  const ip = await clientIp();
  if ((await tooManyAttempts('pw:' + email, 10)) || (await tooManyAttempts('pwip:' + ip, 50))) {
    return { error: 'Zu viele Versuche. Bitte warten Sie 15 Minuten oder melden Sie sich per E-Mail-Link an.', email };
  }
  const user = await findUserByEmail(email);
  const ok = await verifyPassword(password, user?.password_hash ?? null);
  if (!user || !ok) {
    return { error: 'E-Mail-Adresse oder Passwort stimmen nicht.', email };
  }
  await clearAttempts('pw:' + email);
  await createSession(user.id);
  redirect(landing(user.role));
}

export async function sendLoginLink(_: FormState, form: FormData): Promise<FormState> {
  const email = normalizeEmail(String(form.get('email') || ''));
  if (!email || !email.includes('@')) return { error: 'Bitte eine gültige E-Mail-Adresse eingeben.', email };
  const ip = await clientIp();
  if ((await tooManyAttempts('link:' + email, 5, 60)) || (await tooManyAttempts('linkip:' + ip, 30, 60))) {
    return { error: 'Zu viele Anfragen. Bitte versuchen Sie es in einer Stunde wieder.', email };
  }
  const user = await findUserByEmail(email);
  if (user) {
    const { token, minutes } = await createLoginToken(user.id, 'login');
    await sendMail({
      to: user.email,
      subject: 'Ihr Anmelde-Link',
      text:
        `Hallo,\n\nmit diesem Link melden Sie sich bei Ihrer Restaurant-Verwaltung an:\n\n${appUrl('/login/link?token=' + token)}\n\n` +
        `Der Link gilt ${minutes} Minuten und funktioniert nur einmal.\n` +
        `Wenn Sie das nicht angefordert haben, können Sie diese E-Mail einfach ignorieren.`,
    });
  }
  return { ok: NEUTRAL_LINK_MSG, email };
}

export async function confirmLoginLink(form: FormData) {
  const token = String(form.get('token') || '');
  const t = token ? await consumeLoginToken(token, 'login') : null;
  if (!t) redirect('/login?fehler=link');
  const user = await query<{ role: string }>('SELECT role FROM users WHERE id = $1', [t.user_id]);
  await createSession(t.user_id);
  redirect(landing(user.rows[0]?.role ?? 'owner'));
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const email = normalizeEmail(String(form.get('email') || ''));
  if (!email || !email.includes('@')) return { error: 'Bitte eine gültige E-Mail-Adresse eingeben.' };
  const ip = await clientIp();
  if ((await tooManyAttempts('reset:' + email, 5, 60)) || (await tooManyAttempts('resetip:' + ip, 30, 60))) {
    return { error: 'Zu viele Anfragen. Bitte versuchen Sie es in einer Stunde wieder.' };
  }
  const user = await findUserByEmail(email);
  if (user) {
    const { token, minutes } = await createLoginToken(user.id, 'reset');
    await sendMail({
      to: user.email,
      subject: 'Neues Passwort festlegen',
      text:
        `Hallo,\n\nüber diesen Link legen Sie ein neues Passwort für Ihre Restaurant-Verwaltung fest:\n\n` +
        `${appUrl('/login/neues-passwort?token=' + token)}\n\nDer Link gilt ${minutes} Minuten.\n` +
        `Wenn Sie das nicht angefordert haben, bleibt Ihr bisheriges Passwort gültig.`,
    });
  }
  return { ok: NEUTRAL_RESET_MSG };
}

export async function setNewPassword(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get('token') || '');
  const pw = String(form.get('password') || '');
  const pw2 = String(form.get('password2') || '');
  const problem = passwordProblem(pw);
  if (problem) return { error: problem };
  if (pw !== pw2) return { error: 'Die beiden Passwörter sind nicht gleich.' };
  const t = await consumeLoginToken(token, 'reset');
  if (!t) return { error: 'Der Link ist abgelaufen oder wurde schon benutzt. Bitte fordern Sie einen neuen an.' };
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [await hashPassword(pw), t.user_id]);
  await query('DELETE FROM sessions WHERE user_id = $1', [t.user_id]);
  const role = (await query<{ role: string }>('SELECT role FROM users WHERE id = $1', [t.user_id])).rows[0]?.role ?? 'owner';
  await createSession(t.user_id);
  redirect(landing(role));
}

/** Passwort im angemeldeten Zustand festlegen oder ändern. */
export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const s = await getSession();
  if (!s) redirect('/login');
  const current = String(form.get('current') || '');
  const pw = String(form.get('password') || '');
  const pw2 = String(form.get('password2') || '');
  if (s.user.has_password) {
    const row = await findUserByEmail(s.user.email);
    if (!(await verifyPassword(current, row?.password_hash ?? null))) return { error: 'Das bisherige Passwort stimmt nicht.' };
  }
  const problem = passwordProblem(pw);
  if (problem) return { error: problem };
  if (pw !== pw2) return { error: 'Die beiden Passwörter sind nicht gleich.' };
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [await hashPassword(pw), s.user.id]);
  return { ok: 'Das Passwort ist gespeichert. Sie können sich ab jetzt mit Passwort oder per E-Mail-Link anmelden.' };
}

export async function logout() {
  await destroySession();
  redirect('/login');
}
