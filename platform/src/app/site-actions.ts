'use server';

import { queueOrder } from '@/lib/printing';
import { pool, query } from '@/lib/db';
import { appUrl, clientIp, tooManyAttempts } from '@/lib/auth';
import { sendMail } from '@/lib/mail';
import { restaurantForRequest, type Restaurant } from '@/lib/tenant';
import { lunchFrom, lunchTo } from '@/lib/lunch';
import { bookTable, freeTimes, maxOnlineSeats, tableLabel, tablesOf } from '@/lib/tables';
import { TEXT, formatPrice, isOpenAt, toMinutes, viennaNow, weekdayOf, windowsFor, type Hour, type Lang } from '@/lib/site';

export type SiteFormState = { error?: string; ok?: string; values?: Record<string, string> };

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? '').trim().slice(0, max);
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPhone = (v: string) => /^[+()\d\s/-]{6,25}$/.test(v);
const langOf = (fd: FormData): Lang => (fd.get('lang') === 'en' ? 'en' : 'de');

/** Wohin gehen Mails an das Restaurant? Hinterlegte Adresse, sonst alle Wirte. */
async function restaurantInbox(r: Restaurant) {
  if (r.settings.email) return [r.settings.email];
  const { rows } = await query<{ email: string }>(`SELECT email FROM users WHERE restaurant_id = $1 AND role = 'owner'`, [r.id]);
  return rows.map((u) => u.email);
}

async function notifyRestaurant(r: Restaurant, subject: string, text: string, replyTo: string) {
  for (const to of await restaurantInbox(r)) {
    await sendMail({ to, subject, text: text + `\n\nAlles Weitere in Ihrer Verwaltung: ${appUrl('/verwaltung')}`, replyTo });
  }
}

async function hoursOf(r: Restaurant) {
  const { rows } = await query<Hour>('SELECT weekday, opens::text, closes::text FROM opening_hours WHERE restaurant_id = $1', [r.id]);
  return rows;
}

/* ---------------- Tischreservierung ---------------- */

const ERR_RES = {
  de: {
    missing: 'Bitte füllen Sie alle Pflichtfelder aus.', email: 'Bitte prüfen Sie die E-Mail-Adresse.', phone: 'Bitte prüfen Sie die Telefonnummer.',
    past: 'Bitte wählen Sie einen Zeitpunkt in der Zukunft.', far: 'Online können Sie bis zu 90 Tage im Voraus reservieren.',
    closed: 'Zu dieser Zeit haben wir leider geschlossen. Bitte wählen Sie eine andere Uhrzeit.',
    full: 'Zu dieser Zeit ist leider kein passender Tisch mehr frei. Bitte wählen Sie eine andere Uhrzeit oder rufen Sie uns an.',
    guests: 'Für diese Gruppengröße rufen Sie uns bitte an.', busy: 'Zu viele Anfragen. Bitte versuchen Sie es später noch einmal.',
  },
  en: {
    missing: 'Please fill in all required fields.', email: 'Please check the email address.', phone: 'Please check the phone number.',
    past: 'Please choose a time in the future.', far: 'Online bookings are possible up to 90 days ahead.',
    closed: 'We are closed at that time. Please choose another time.',
    full: 'Sorry, no suitable table is free at that time. Please choose another time or give us a call.',
    guests: 'For a group of this size please give us a call.', busy: 'Too many requests. Please try again later.',
  },
};

export async function reserveTable(_: SiteFormState, fd: FormData): Promise<SiteFormState> {
  const lang = langOf(fd);
  const e = ERR_RES[lang];
  const values = { date: str(fd, 'date', 10), time: str(fd, 'time', 5), guests: str(fd, 'guests', 3), name: str(fd, 'name', 100), email: str(fd, 'email', 200), phone: str(fd, 'phone', 30), note: str(fd, 'note', 1000) };
  const back = (error: string) => ({ error, values });

  if (str(fd, 'website')) return { ok: TEXT[lang].resThanks }; // Spam-Falle: unsichtbares Feld wurde ausgefüllt
  const r = await restaurantForRequest();
  if (!r || r.settings.reservations === false || r.settings.hidden_sections?.includes('reserve')) return back(e.missing);

  const { date, time, name, email, phone, note } = values;
  const guests = Number(values.guests);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time) || !name || !email || !phone || !guests) return back(e.missing);
  if (!isEmail(email)) return back(e.email);
  if (!isPhone(phone)) return back(e.phone);
  if (guests < 1 || guests > (r.settings.max_guests ?? 10)) return back(e.guests);

  const now = viennaNow();
  if (date < now.date || (date === now.date && toMinutes(time) <= now.minutes + 30)) return back(e.past);
  const max = new Date(); max.setDate(max.getDate() + 90);
  if (date > max.toISOString().slice(0, 10)) return back(e.far);

  // Gewünschte Zeit muss in den Öffnungszeiten liegen (Tisch spätestens 1 Stunde vor Schluss).
  const hours = await hoursOf(r);
  const wd = weekdayOf(date);
  const m = toMinutes(time);
  const fits = windowsFor(hours, wd).some(([o, c]) => m >= o && m <= c - 60);
  if (!fits || r.closed_on === date) return back(e.closed);

  const ip = await clientIp();
  if (await tooManyAttempts(`res:${ip}`, 10, 60)) return back(e.busy);

  // Mit eingetragenen Tischen: Tisch automatisch vergeben und sofort bestätigen.
  const tables = await tablesOf(r.id);
  if (tables.length) {
    if (guests > maxOnlineSeats(tables)) return back(e.guests);
    const booked = await bookTable(r, { date, time, guests, name, email, phone, note, lang, source: 'web' });
    if (!booked) return back(e.full);
    const when = new Intl.DateTimeFormat('de-AT', { dateStyle: 'full' }).format(new Date(date + 'T12:00:00Z')) + `, ${time} Uhr`;
    const whenGuest = lang === 'en'
      ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'full' }).format(new Date(date + 'T12:00:00Z')) + `, ${time}`
      : when;
    await notifyRestaurant(r, `Neue Reservierung: ${guests} Pers., ${when}, ${tableLabel(booked.table)}`,
      `Automatisch bestätigt über die Website:\n\n${when}\n${guests} Personen · ${tableLabel(booked.table)}\n${name}\nTelefon: ${phone}\nE-Mail: ${email}${note ? `\nAnmerkung: ${note}` : ''}\n\nAbsagen können Sie unter „Heute“.`, email);
    await sendMail({
      to: email,
      subject: lang === 'en' ? `Your table at ${r.name} is confirmed` : `Ihr Tisch bei ${r.name} ist bestätigt`,
      text: lang === 'en'
        ? `Hello ${name},\n\nyour table for ${guests} on ${whenGuest} is confirmed. We look forward to seeing you!\nIf your plans change, please let us know.\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`
        : `Guten Tag ${name},\n\nIhr Tisch für ${guests} Personen am ${when} ist bestätigt. Wir freuen uns auf Sie!\nFalls etwas dazwischenkommt, geben Sie uns bitte Bescheid.\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`,
      replyTo: r.settings.email,
    });
    return { ok: TEXT[lang].resConfirmed };
  }

  await query(
    `INSERT INTO reservations (restaurant_id, starts_at, guests, name, email, phone, note, lang)
     VALUES ($1, ($2::date + $3::time) AT TIME ZONE 'Europe/Vienna', $4, $5, $6, $7, $8, $9)`,
    [r.id, date, time, guests, name, email, phone, note, lang],
  );

  const when = new Intl.DateTimeFormat('de-AT', { dateStyle: 'full' }).format(new Date(date + 'T12:00:00Z')) + `, ${time} Uhr`;
  const whenGuest = lang === 'en'
    ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'full' }).format(new Date(date + 'T12:00:00Z')) + `, ${time}`
    : when;
  await notifyRestaurant(r, `Neue Reservierungsanfrage: ${guests} Pers., ${when}`,
    `Neue Anfrage über die Website:\n\n${when}\n${guests} Personen\n${name}\nTelefon: ${phone}\nE-Mail: ${email}${note ? `\nAnmerkung: ${note}` : ''}\n\nBitte bestätigen oder absagen.`, email);
  await sendMail({
    to: email,
    subject: lang === 'en' ? `Your table request at ${r.name}` : `Ihre Reservierungsanfrage bei ${r.name}`,
    text: lang === 'en'
      ? `Hello ${name},\n\nthank you for your request for ${guests} guests on ${whenGuest}. We will confirm your table by email shortly.\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`
      : `Guten Tag ${name},\n\ndanke für Ihre Anfrage für ${guests} Personen am ${when}. Wir bestätigen Ihren Tisch in Kürze per E-Mail.\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`,
    replyTo: r.settings.email,
  });
  return { ok: TEXT[lang].resThanks };
}

/* ---------------- Online-Bestellung ---------------- */

const ERR_ORD = {
  de: {
    empty: 'Ihre Bestellung ist leer.', missing: 'Bitte füllen Sie alle Pflichtfelder aus.', email: 'Bitte prüfen Sie die E-Mail-Adresse.',
    phone: 'Bitte prüfen Sie die Telefonnummer.', changed: 'Ein Gericht ist gerade nicht verfügbar. Bitte prüfen Sie Ihre Bestellung.',
    lunchTime: 'Das Tagesmenü gibt es nur von {from} bis {to} Uhr. Bitte wählen Sie eine Abholzeit in dieser Zeit.',
    closed: 'Online-Bestellungen nehmen wir während der Öffnungszeiten an.', time: 'Bitte wählen Sie eine Uhrzeit innerhalb der heutigen Öffnungszeiten, mindestens 20 Minuten ab jetzt.',
    min: 'Der Mindestbestellwert für Lieferung ist', noDelivery: 'Wir liefern derzeit nicht.', busy: 'Zu viele Bestellungen. Bitte rufen Sie uns an.',
    noCard: 'Kartenzahlung ist hier leider nicht möglich.',
  },
  en: {
    empty: 'Your order is empty.', missing: 'Please fill in all required fields.', email: 'Please check the email address.',
    phone: 'Please check the phone number.', changed: 'A dish is currently unavailable. Please check your order.',
    lunchTime: 'The lunch menu is only available from {from} to {to}. Please choose a time in that window.',
    closed: 'We accept online orders during opening hours.', time: 'Please choose a time within today’s opening hours, at least 20 minutes from now.',
    min: 'The minimum order for delivery is', noDelivery: 'We do not deliver at the moment.', busy: 'Too many orders. Please give us a call.',
    noCard: 'Card payment is not available here.',
  },
};

export type OrderLine = { id: string; qty: number };

export async function placeOrder(_: SiteFormState, fd: FormData): Promise<SiteFormState & { number?: number }> {
  const lang = langOf(fd);
  const e = ERR_ORD[lang];
  const values = {
    mode: str(fd, 'mode', 10), when: str(fd, 'when', 5), name: str(fd, 'name', 100), email: str(fd, 'email', 200), phone: str(fd, 'phone', 30),
    street: str(fd, 'street', 150), city: str(fd, 'city', 100), note: str(fd, 'note', 1000), payment: str(fd, 'payment', 10),
  };
  const back = (error: string) => ({ error, values });
  if (str(fd, 'website')) return back(e.busy);

  const r = await restaurantForRequest();
  if (!r || r.settings.ordering === false || r.settings.hidden_sections?.includes('order')) return back(e.closed);

  let lines: OrderLine[];
  try {
    lines = (JSON.parse(String(fd.get('items') || '[]')) as OrderLine[])
      .map((l) => ({ id: String(l.id), qty: Math.floor(Number(l.qty)) }))
      .filter((l) => /^[0-9a-f-]{36}$/.test(l.id) && l.qty > 0 && l.qty <= 50);
  } catch { lines = []; }
  if (!lines.length || lines.length > 60) return back(e.empty);

  const mode = values.mode === 'delivery' ? 'delivery' : 'pickup';
  const payment = values.payment === 'card' ? 'card' : 'cash';
  const { name, email, phone, street, city, note } = values;
  if (!name || !phone || !email || (mode === 'delivery' && (!street || !city))) return back(e.missing);
  if (!isEmail(email)) return back(e.email);
  if (!isPhone(phone)) return back(e.phone);
  if (mode === 'delivery' && !r.settings.delivery) return back(e.noDelivery);
  if (payment === 'card' && r.settings.card_payment === false) return back(e.noCard);

  // Zeit: jetzt offen (so bald wie möglich) oder Uhrzeit heute innerhalb der Öffnungszeiten.
  const hours = await hoursOf(r);
  const now = viennaNow();
  if (r.closed_on === now.date) return back(e.closed);
  let wanted: string | null = null;
  if (values.when && values.when !== 'asap') {
    if (!/^\d{2}:\d{2}$/.test(values.when)) return back(e.time);
    const m = toMinutes(values.when);
    if (m < now.minutes + 20 || !isOpenAt(hours, now.weekday, m)) return back(e.time);
    wanted = values.when;
  } else if (!isOpenAt(hours, now.weekday, now.minutes)) {
    return back(e.closed);
  }

  // Preise immer aus der Datenbank, nie aus dem Browser.
  const { rows: dishes } = await query<{ id: string; name: string; number: string | null; price_cents: number }>(
    'SELECT id, name, number, price_cents FROM dishes WHERE restaurant_id = $1 AND available AND id = ANY($2::uuid[])',
    [r.id, lines.map((l) => l.id)],
  );
  // Tagesmenü-Positionen: nur das heutige Menü, und nur für eine Zeit innerhalb der Mittagszeit.
  const rest = lines.map((l) => l.id).filter((id) => !dishes.some((d) => d.id === id));
  if (rest.length) {
    const { rows: mains } = await query<{ id: string; name: string; price_cents: number }>(
      `SELECT x.id, $3 || ': ' || x.name AS name, m.price_cents FROM daily_menu_mains x JOIN daily_menus m ON m.id = x.menu_id
        WHERE m.restaurant_id = $1 AND m.day = $4 AND x.id = ANY($2::uuid[])`, [r.id, rest, TEXT.de.lunchMenu, now.date]);
    const at = wanted ? toMinutes(wanted) : now.minutes;
    if (mains.length && (at < toMinutes(lunchFrom(r)) || at > toMinutes(lunchTo(r)))) {
      return back(e.lunchTime.replace('{from}', lunchFrom(r)).replace('{to}', lunchTo(r)));
    }
    dishes.push(...mains.map((x) => ({ ...x, number: null })));
  }
  if (dishes.length !== new Set(lines.map((l) => l.id)).size) return back(e.changed);
  const items = lines.map((l) => {
    const d = dishes.find((x) => x.id === l.id)!;
    return { dish_id: d.id, name: d.name, number: d.number, qty: l.qty, price_cents: d.price_cents };
  });
  const subtotal = items.reduce((s, i) => s + i.qty * i.price_cents, 0);
  const fee = mode === 'delivery' ? r.settings.delivery_fee_cents ?? 0 : 0;
  if (mode === 'delivery' && subtotal < (r.settings.min_order_cents ?? 0)) return back(`${e.min} ${formatPrice(r.settings.min_order_cents ?? 0, lang)}.`);

  const ip = await clientIp();
  if (await tooManyAttempts(`ord:${ip}`, 8, 60)) return back(e.busy);

  const customer = { name, email, phone, street: mode === 'delivery' ? street : '', city: mode === 'delivery' ? city : '', note, lang };
  const client = await pool.connect();
  let number: number;
  let orderId = '';
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`order:${r.id}`]);
    const n = await client.query<{ n: number }>('SELECT coalesce(max(number), 0) + 1 AS n FROM orders WHERE restaurant_id = $1', [r.id]);
    number = n.rows[0].n;
    const ins = await client.query<{ id: string }>(
      `INSERT INTO orders (restaurant_id, number, mode, wanted_at, items, subtotal_cents, fee_cents, total_cents, customer, payment)
       VALUES ($1, $2, $3, CASE WHEN $4::text IS NULL THEN NULL ELSE ($11::date + $4::time) AT TIME ZONE 'Europe/Vienna' END, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [r.id, number, mode, wanted, JSON.stringify(items), subtotal, fee, subtotal + fee, JSON.stringify(customer), payment, now.date],
    );
    orderId = ins.rows[0].id;
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  // Bondrucker: Fehler beim Einreihen darf die Bestellung nicht verhindern.
  await queueOrder(r.id, orderId, 'new').catch((err) => console.error('Druckauftrag', err));

  const eur = (c: number) => formatPrice(c, 'de');
  const list = items.map((i) => `${i.qty} × ${i.number ? i.number + ' ' : ''}${i.name}  ${eur(i.qty * i.price_cents)}`).join('\n');
  const sums = `Zwischensumme ${eur(subtotal)}${fee ? `\nLiefergebühr ${eur(fee)}` : ''}\nGesamt ${eur(subtotal + fee)}`;
  await notifyRestaurant(r, `Neue Bestellung Nr. ${number}: ${mode === 'delivery' ? 'Lieferung' : 'Abholung'} ${wanted ?? 'so bald wie möglich'}`,
    `Bestellung Nr. ${number}\n${mode === 'delivery' ? `Lieferung an: ${street}, ${city}` : 'Abholung'}\nWann: ${wanted ? wanted + ' Uhr' : 'so bald wie möglich'}\nZahlung: ${payment === 'card' ? 'Karte' : 'bar'}\n\n${list}\n\n${sums}\n\n${name}\nTelefon: ${phone}\nE-Mail: ${email}${note ? `\nAnmerkung: ${note}` : ''}`, email);

  const t = TEXT[lang];
  const listGuest = items.map((i) => `${i.qty} × ${i.name}  ${formatPrice(i.qty * i.price_cents, lang)}`).join('\n');
  await sendMail({
    to: email,
    subject: lang === 'en' ? `Your order no. ${number} at ${r.name}` : `Ihre Bestellung Nr. ${number} bei ${r.name}`,
    text: (lang === 'en'
      ? `Hello ${name},\n\nthank you for your order. We will start preparing it right away.\n\n`
      : `Guten Tag ${name},\n\ndanke für Ihre Bestellung. Wir legen gleich los.\n\n`)
      + `${listGuest}\n\n${t.total}: ${formatPrice(subtotal + fee, lang)} (${payment === 'card' ? t.card : t.cash})\n`
      + `${mode === 'delivery' ? `${t.delivery}: ${street}, ${city}` : t.pickup}${wanted ? `, ${wanted}` : ''}\n\n${r.name}${r.settings.phone ? `\n${r.settings.phone}` : ''}`,
    replyTo: r.settings.email,
  });

  return { ok: t.orderThanks, number };
}

/* ---------------- Freie Uhrzeiten für die Reservierung ---------------- */

export async function availableTimes(date: string, guests: number): Promise<{ times: string[]; tooBig?: boolean }> {
  const r = await restaurantForRequest();
  if (!r || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(guests) || guests < 1 || guests > 50) return { times: [] };
  const tables = await tablesOf(r.id);
  if (guests > maxOnlineSeats(tables)) return { times: [], tooBig: true };
  const now = viennaNow();
  const max = new Date(); max.setDate(max.getDate() + 90);
  if (date < now.date || date > max.toISOString().slice(0, 10)) return { times: [] };
  return { times: await freeTimes(r, await hoursOf(r), date, guests) };
}
