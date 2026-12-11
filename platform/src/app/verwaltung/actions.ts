'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getSession, setActingRestaurant } from '@/lib/auth';
import { adminContext } from '@/lib/admin';
import { one } from '@/lib/db';
import { sendMail } from '@/lib/mail';
import { bookTable } from '@/lib/tables';
import { queueOrder } from '@/lib/printing';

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
  const o = await one<{ id: string; number: number; mode: string; customer: { name: string; email: string; lang?: string } }>(
    `UPDATE orders SET status = $3 WHERE id = $1 AND restaurant_id = $2 AND status = ANY($4) RETURNING id, number, mode, customer`,
    [id(fd), rid, step.to, step.from]);
  if (o && step.to === 'accepted') await queueOrder(rid, o.id, 'accepted').catch((err) => console.error('Druckauftrag', err));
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
  const res = await one<{ name: string; email: string; guests: number; lang: string; day: string; time: string; was: string }>(
    `UPDATE reservations r SET status = $3 FROM (SELECT id, status AS was FROM reservations WHERE id = $1) old
      WHERE r.id = old.id AND r.restaurant_id = $2 AND r.status <> $3
     RETURNING r.name, r.email, r.guests, r.lang, old.was,
       to_char(r.starts_at AT TIME ZONE 'Europe/Vienna', 'YYYY-MM-DD') AS day, to_char(r.starts_at AT TIME ZONE 'Europe/Vienna', 'HH24:MI') AS time`,
    [id(fd), rid, to]);
  if (res && res.email) {
    const cancelled = res.was === 'confirmed' && to === 'declined';
    const en = res.lang === 'en';
    const date = new Intl.DateTimeFormat(en ? 'en-GB' : 'de-AT', { dateStyle: 'full' }).format(new Date(res.day + 'T12:00:00Z'));
    const when = en ? `${date}, ${res.time}` : `${date}, ${res.time} Uhr`;
    const ok = to === 'confirmed';
    await sendMail({
      to: res.email,
      replyTo: r.settings.email,
      subject: en ? `Your table at ${r.name}: ${ok ? 'confirmed' : cancelled ? 'cancelled' : 'not available'}` : `Ihr Tisch bei ${r.name}: ${ok ? 'bestätigt' : cancelled ? 'abgesagt' : 'leider nicht möglich'}`,
      text: en
        ? `Hello ${res.name},\n\n${ok ? `your table for ${res.guests} on ${when} is confirmed. We look forward to seeing you!` : cancelled ? `unfortunately we have to cancel your reservation on ${when}. We apologise. Please give us a call.` : `unfortunately we are fully booked on ${when}. Please choose another time or give us a call.`}\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`
        : `Guten Tag ${res.name},\n\n${ok ? `Ihr Tisch für ${res.guests} Personen am ${when} ist bestätigt. Wir freuen uns auf Sie!` : cancelled ? `Ihre Reservierung am ${when} müssen wir leider absagen. Bitte entschuldigen Sie, rufen Sie uns gerne an.` : `am ${when} sind wir leider ausgebucht. Bitte wählen Sie eine andere Zeit oder rufen Sie uns an.`}\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`,
    });
  }
  revalidatePath('/verwaltung', 'layout');
}

/* ---------- Reservierung von Hand eintragen (z. B. Telefon) ---------- */

export type PhoneResState = { error?: string; values?: Record<string, string>; offerWithout?: boolean };

export async function addPhoneReservation(_: PhoneResState, fd: FormData): Promise<PhoneResState> {
  const { restaurant: r } = await adminContext();
  const f = (k: string, max = 200) => String(fd.get(k) ?? '').trim().slice(0, max);
  const values = { date: f('date', 10), time: f('time', 5), guests: f('guests', 3), name: f('name', 100), phone: f('phone', 30), note: f('note', 500) };
  const guests = Number(values.guests);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date) || !/^\d{2}:\d{2}$/.test(values.time) || !values.name || !(guests >= 1 && guests <= 200)) {
    return { error: 'Bitte Datum, Uhrzeit, Personen und Name ausfüllen.', values };
  }
  const withoutTable = fd.get('without_table') === 'on';
  const booked = await bookTable(r, { ...values, guests, email: '', lang: 'de', source: 'phone', withoutTable });
  if (!booked) return { error: 'Zu dieser Zeit ist kein passender Tisch frei.', values, offerWithout: true };
  revalidatePath('/verwaltung', 'layout'); revalidatePath('/'); revalidatePath('/en');
  redirect(`/verwaltung/plan?tag=${values.date}&eingetragen=1`);
}
