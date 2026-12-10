'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getSession, setActingRestaurant } from '@/lib/auth';
import { adminContext } from '@/lib/admin';
import { one } from '@/lib/db';
import { sendMail } from '@/lib/mail';

export async function backToPlatform() {
  const s = await getSession();
  if (!s || s.user.role !== 'superadmin') redirect('/login');
  await setActingRestaurant(null);
  redirect('/plattform');
}

const id = (fd: FormData) => String(fd.get('id') ?? '');

/* ---------- Bestellungen ---------- */

const ORDER_STEPS: Record<string, { from: string[]; to: string }> = {
  accept: { from: ['new'], to: 'accepted' },
  done: { from: ['accepted'], to: 'done' },
  cancel: { from: ['new', 'accepted'], to: 'cancelled' },
};

export async function orderStatus(fd: FormData) {
  const { restaurant: r, rid } = await adminContext();
  const step = ORDER_STEPS[String(fd.get('step'))];
  if (!step) return;
  const minutes = Number(fd.get('minutes')) || null;
  const o = await one<{ number: number; mode: string; customer: { name: string; email: string; lang?: string } }>(
    `UPDATE orders SET status = $3 WHERE id = $1 AND restaurant_id = $2 AND status = ANY($4) RETURNING number, mode, customer`,
    [id(fd), rid, step.to, step.from]);
  if (o && step.to !== 'done') {
    const en = o.customer.lang === 'en';
    const accepted = step.to === 'accepted';
    const ready = accepted && minutes
      ? (en ? ` It will be ${o.mode === 'delivery' ? 'with you' : 'ready'} in about ${minutes} minutes.` : ` Sie ist in etwa ${minutes} Minuten ${o.mode === 'delivery' ? 'bei Ihnen' : 'fertig'}.`)
      : '';
    await sendMail({
      to: o.customer.email,
      replyTo: r.settings.email,
      subject: en
        ? `Order no. ${o.number}: ${accepted ? 'confirmed' : 'cancelled'}`
        : `Bestellung Nr. ${o.number}: ${accepted ? 'angenommen' : 'storniert'}`,
      text: en
        ? `Hello ${o.customer.name},\n\n${accepted ? `we have confirmed your order no. ${o.number}.${ready}` : `unfortunately we cannot accept your order no. ${o.number}. Please give us a call.`}\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`
        : `Guten Tag ${o.customer.name},\n\n${accepted ? `wir haben Ihre Bestellung Nr. ${o.number} angenommen.${ready}` : `Ihre Bestellung Nr. ${o.number} können wir leider nicht annehmen. Bitte rufen Sie uns an.`}\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`,
    });
  }
  revalidatePath('/verwaltung', 'layout');
}

/* ---------- Reservierungen ---------- */

export async function reservationStatus(fd: FormData) {
  const { restaurant: r, rid } = await adminContext();
  const to = fd.get('step') === 'confirm' ? 'confirmed' : 'declined';
  const res = await one<{ name: string; email: string; guests: number; lang: string; day: string; time: string }>(
    `UPDATE reservations SET status = $3 WHERE id = $1 AND restaurant_id = $2 AND status <> $3
     RETURNING name, email, guests, lang,
       to_char(starts_at AT TIME ZONE 'Europe/Vienna', 'YYYY-MM-DD') AS day, to_char(starts_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS time`,
    [id(fd), rid, to]);
  if (res) {
    const en = res.lang === 'en';
    const date = new Intl.DateTimeFormat(en ? 'en-GB' : 'de-AT', { dateStyle: 'full' }).format(new Date(res.day + 'T12:00:00Z'));
    const when = en ? `${date}, ${res.time}` : `${date}, ${res.time} Uhr`;
    const ok = to === 'confirmed';
    await sendMail({
      to: res.email,
      replyTo: r.settings.email,
      subject: en ? `Your table at ${r.name}: ${ok ? 'confirmed' : 'not available'}` : `Ihr Tisch bei ${r.name}: ${ok ? 'bestätigt' : 'leider nicht möglich'}`,
      text: en
        ? `Hello ${res.name},\n\n${ok ? `your table for ${res.guests} on ${when} is confirmed. We look forward to seeing you!` : `unfortunately we are fully booked on ${when}. Please choose another time or give us a call.`}\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`
        : `Guten Tag ${res.name},\n\n${ok ? `Ihr Tisch für ${res.guests} Personen am ${when} ist bestätigt. Wir freuen uns auf Sie!` : `am ${when} sind wir leider ausgebucht. Bitte wählen Sie eine andere Zeit oder rufen Sie uns an.`}\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`,
    });
  }
  revalidatePath('/verwaltung', 'layout');
}
