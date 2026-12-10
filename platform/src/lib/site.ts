import 'server-only';
import { query } from './db';
import type { Restaurant } from './tenant';
import { contrast, inkOn, isHex, paletteFromBg, readableAccent } from './color';

export type Lang = 'de' | 'en';
export const TZ = 'Europe/Vienna';

/* ---------- Stil-Varianten (wie in der Design-Vorschau) ---------- */

export const FONT_STACKS = {
  'serif-classic': 'Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, serif',
  'serif-modern': '"Iowan Old Style", "Palatino Linotype", Palatino, "URW Palladio L", P052, Georgia, serif',
  'serif-display': 'Didot, "Bodoni MT", "Book Antiqua", Garamond, "Times New Roman", serif',
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
};

type Preset = { label: string; bg: string; surface: string; ink: string; muted: string; line: string; accent: string; accentInk: string; font: keyof typeof FONT_STACKS };

export const PRESETS: Record<string, Preset> = {
  pizzeria: { label: 'Pizzeria / Italienisch', bg: '#FBF7F1', surface: '#FFFFFF', ink: '#2A1F1A', muted: '#6B5A50', line: '#E8DED3', accent: '#B3261E', accentInk: '#FFFFFF', font: 'serif-modern' },
  taverne: { label: 'Griechische Taverne', bg: '#F4F7FA', surface: '#FFFFFF', ink: '#0F2A3D', muted: '#4A6172', line: '#D6E0E8', accent: '#1F5F99', accentInk: '#FFFFFF', font: 'serif-classic' },
  gasthaus: { label: 'Österreichisches Gasthaus', bg: '#F6F3EA', surface: '#FFFFFF', ink: '#22301F', muted: '#56614F', line: '#E1DCCB', accent: '#3F6B3A', accentInk: '#FFFFFF', font: 'serif-display' },
  asia: { label: 'Asiatisch (dunkel)', bg: '#16130F', surface: '#221D17', ink: '#F3EDE2', muted: '#BDB3A4', line: '#3D342A', accent: '#D4A13A', accentInk: '#16130F', font: 'serif-classic' },
  modern: { label: 'Modern / neutral', bg: '#FFFFFF', surface: '#F5F5F4', ink: '#1C1917', muted: '#57534E', line: '#E7E5E4', accent: '#C2410C', accentInk: '#FFFFFF', font: 'sans' },
};

/** Farben eines Stils, optional mit eigenem Hintergrund und eigener Akzentfarbe. */
export function palette(style: string, bgColor?: string, accentColor?: string) {
  const base = PRESETS[style] ?? PRESETS.pizzeria;
  const p = { ...base, ...(isHex(bgColor) ? paletteFromBg(bgColor) : {}) };
  // Akzentfarbe des Stils passt evtl. nicht zum eigenen Hintergrund: dann lesbare Ersatzfarbe.
  let accent = isHex(accentColor) && contrast(accentColor, p.bg) >= 3 ? accentColor : base.accent;
  if (contrast(accent, p.bg) < 3) accent = readableAccent(accent, p.bg);
  return { ...p, accent, accentInk: inkOn(accent) };
}

export function styleVars(style: string, bgColor?: string, accentColor?: string): React.CSSProperties {
  const p = palette(style, bgColor, accentColor);
  const { accent, accentInk } = p;
  return {
    '--gv-bg': p.bg, '--gv-surface': p.surface, '--gv-ink': p.ink, '--gv-muted': p.muted, '--gv-line': p.line,
    '--gv-accent': accent, '--gv-accent-ink': accentInk, '--gv-font-head': FONT_STACKS[p.font],
  } as React.CSSProperties;
}

/* ---------- Texte DE / EN ---------- */

const de = {
  menu: 'Speisekarte', reserve: 'Reservieren', order: 'Bestellen', directions: 'Anfahrt', gallery: 'Fotos', about: 'Über uns',
  bookTable: 'Tisch reservieren', viewMenu: 'Speisekarte ansehen', openToday: 'Heute geöffnet', closedToday: 'Heute geschlossen',
  openNow: 'Jetzt geöffnet', closedNow: 'Jetzt geschlossen', call: 'Anrufen', address: 'Adresse', phone: 'Telefon',
  hours: 'Öffnungszeiten', closed: 'Ruhetag', vegetarian: 'vegetarisch', vegan: 'vegan', spicy: 'scharf', allergens: 'Allergene',
  allergenNote: 'Allergenkennzeichnung nach österreichischer Allergeninformationsverordnung. Fragen Sie gerne unser Team.', allergenLegend: 'Allergene und Symbole erklärt', symbols: 'Symbole',
  photoSoon: 'Fotos folgen in Kürze.', mapLoad: 'Karte anzeigen', mapNote: 'Die Karte kommt von Google Maps. Erst wenn Sie sie laden, werden Daten (z. B. Ihre IP-Adresse) an Google übertragen.', mapRemember: 'Auf diesem Gerät merken', mapForget: 'Karte nicht mehr automatisch laden',
  mapOpen: 'In Google Maps öffnen', route: 'Route planen', menuButton: 'Menü',
  // Reservierung
  resIntro: 'Schicken Sie uns Ihre Anfrage. Sie bekommen eine Bestätigung per E-Mail.',
  date: 'Datum', time: 'Uhrzeit', guests: 'Personen', name: 'Name', email: 'E-Mail', note: 'Anmerkung (optional)',
  send: 'Anfrage senden', resLarge: 'Für größere Gruppen rufen Sie uns bitte an.',
  resThanks: 'Danke! Ihre Anfrage ist bei uns. Wir melden uns per E-Mail, sobald der Tisch bestätigt ist.',
  resConfirmed: 'Ihr Tisch ist reserviert! Die Bestätigung kommt gleich per E-Mail. Wir freuen uns auf Sie.',
  freeTimes: 'Freie Uhrzeiten', pickDate: 'Bitte zuerst Datum und Personen wählen.', fullDay: 'An diesem Tag ist für diese Personenzahl leider alles ausgebucht. Bitte wählen Sie einen anderen Tag oder rufen Sie uns an.',
  loading: 'Freie Zeiten werden gesucht …', resIntroAuto: 'Wählen Sie Datum und Personenzahl, dann sehen Sie die freien Uhrzeiten. Die Bestätigung kommt sofort.',
  lunchTitle: 'Heute Mittag', lunchMenu: 'Tagesmenü', lunchHours: 'Tagesmenü {from}–{to} Uhr', lunchChoose: 'Hauptspeise wählen:', lunchWeek: 'Diese Woche', lunchReserve: 'Tisch zu Mittag reservieren', lunchToday: 'heute', lunchOrderHint: 'Online bestellbar, Abholung oder Lieferung von {from} bis {to} Uhr.',
  lunchAdded: 'im Warenkorb',
  // Bestellung
  orderIntro: 'Wählen Sie Ihre Gerichte in der Speisekarte. Bezahlt wird bar oder mit Karte bei Abholung bzw. Lieferung.',
  add: 'Hinzufügen', cart: 'Ihre Bestellung', cartEmpty: 'Noch nichts ausgewählt. Tippen Sie in der Speisekarte auf „+“.',
  pickup: 'Abholen', delivery: 'Lieferung', subtotal: 'Zwischensumme', deliveryFee: 'Liefergebühr', total: 'Gesamt',
  minOrder: 'Mindestbestellwert für Lieferung', asap: 'So bald wie möglich', when: 'Wann?', street: 'Straße und Hausnummer',
  zipCity: 'PLZ und Ort', payment: 'Bezahlung', cash: 'Bar', card: 'Karte', placeOrder: 'Verbindlich bestellen',
  orderClosed: 'Online-Bestellungen nehmen wir während der Öffnungszeiten an.', orderThanks: 'Danke für Ihre Bestellung!',
  orderNumber: 'Bestellnummer', remove: 'Entfernen', less: 'Weniger', more: 'Mehr', items: 'Artikel', toCart: 'Zur Bestellung',
  privacyHint: 'Ihre Angaben verwenden wir nur für diese Anfrage.',
  weekdays: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
  short: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
  and: 'und', clock: 'Uhr', imprint: 'Impressum', privacy: 'Datenschutz',
};

const en: typeof de = {
  menu: 'Menu', reserve: 'Book', order: 'Order', directions: 'Directions', gallery: 'Photos', about: 'About us',
  bookTable: 'Book a table', viewMenu: 'View menu', openToday: 'Open today', closedToday: 'Closed today',
  openNow: 'Open now', closedNow: 'Closed now', call: 'Call', address: 'Address', phone: 'Phone',
  hours: 'Opening hours', closed: 'Closed', vegetarian: 'vegetarian', vegan: 'vegan', spicy: 'spicy', allergens: 'Allergens',
  allergenNote: 'Allergen labelling according to Austrian and EU regulations. Please ask our staff.', allergenLegend: 'Allergens and symbols explained', symbols: 'Symbols',
  photoSoon: 'Photos coming soon.', mapLoad: 'Show map', mapNote: 'The map is provided by Google Maps. Data such as your IP address is only sent to Google once you load it.', mapRemember: 'Remember on this device', mapForget: 'Stop loading the map automatically',
  mapOpen: 'Open in Google Maps', route: 'Get directions', menuButton: 'Menu',
  resIntro: 'Send us your request. You will receive a confirmation by email.',
  date: 'Date', time: 'Time', guests: 'Guests', name: 'Name', email: 'Email', note: 'Note (optional)',
  send: 'Send request', resLarge: 'For larger groups please give us a call.',
  resThanks: 'Thank you! We have received your request and will email you as soon as your table is confirmed.',
  resConfirmed: 'Your table is booked! The confirmation is on its way by email. We look forward to seeing you.',
  freeTimes: 'Available times', pickDate: 'Please choose a date and the number of guests first.', fullDay: 'Sorry, we are fully booked for this number of guests on that day. Please choose another day or give us a call.',
  loading: 'Looking for free times …', resIntroAuto: 'Choose a date and the number of guests to see available times. Confirmation is instant.',
  lunchTitle: 'Lunch today', lunchMenu: 'Lunch menu', lunchHours: 'Lunch menu {from}–{to}', lunchChoose: 'Choose your main course:', lunchWeek: 'This week', lunchReserve: 'Book a table for lunch', lunchToday: 'today', lunchOrderHint: 'Order online for pickup or delivery between {from} and {to}.',
  lunchAdded: 'in your cart',
  orderIntro: 'Choose your dishes from the menu. Pay cash or by card on pickup or delivery.',
  add: 'Add', cart: 'Your order', cartEmpty: 'Nothing selected yet. Tap “+” in the menu.',
  pickup: 'Pickup', delivery: 'Delivery', subtotal: 'Subtotal', deliveryFee: 'Delivery fee', total: 'Total',
  minOrder: 'Minimum order for delivery', asap: 'As soon as possible', when: 'When?', street: 'Street and number',
  zipCity: 'Postcode and city', payment: 'Payment', cash: 'Cash', card: 'Card', placeOrder: 'Place order',
  orderClosed: 'We accept online orders during opening hours.', orderThanks: 'Thank you for your order!',
  orderNumber: 'Order number', remove: 'Remove', less: 'Less', more: 'More', items: 'items', toCart: 'View order',
  privacyHint: 'We only use your details for this request.',
  weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  short: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  and: 'and', clock: '', imprint: 'Legal notice', privacy: 'Privacy',
};

export const TEXT = { de, en };
export type Texts = typeof de;

/** Englische Fassung eines Felds, sonst die deutsche. */
export function pick(lang: Lang, deVal?: string | null, enVal?: string | null) {
  return (lang === 'en' && enVal ? enVal : deVal) || '';
}

export { formatPrice } from './format';

/* ---------- Zeit ---------- */

/** Jetzt in Wien: Wochentag (0 = Montag), Minuten seit Mitternacht, Datum JJJJ-MM-TT. */
export function viennaNow(d = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).map((p) => [p.type, p.value]),
  );
  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday);
  return { weekday, minutes: Number(parts.hour) * 60 + Number(parts.minute), date: `${parts.year}-${parts.month}-${parts.day}` };
}

export function weekdayOf(date: string) {
  const d = new Date(date + 'T12:00:00Z');
  return (d.getUTCDay() + 6) % 7;
}

export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export type Hour = { weekday: number; opens: string; closes: string };

/** Zeitfenster eines Tages in Minuten; Fenster über Mitternacht enden bei 24:00. */
export function windowsFor(hours: Hour[], weekday: number) {
  return hours
    .filter((h) => h.weekday === weekday)
    .map((h) => {
      const o = toMinutes(h.opens);
      let c = toMinutes(h.closes);
      if (c <= o) c = 24 * 60;
      return [o, c] as [number, number];
    })
    .sort((a, b) => a[0] - b[0]);
}

export function isOpenAt(hours: Hour[], weekday: number, minutes: number) {
  return windowsFor(hours, weekday).some(([o, c]) => minutes >= o && minutes < c);
}

const hhmm = (t: string) => t.slice(0, 5);

/** Öffnungszeiten für die Anzeige, gleiche aufeinanderfolgende Tage zusammengefasst. */
export function groupedHours(hours: Hour[], lang: Lang, todayWeekday: number) {
  const t = TEXT[lang];
  const perDay = Array.from({ length: 7 }, (_, d) =>
    hours.filter((h) => h.weekday === d).sort((a, b) => a.opens.localeCompare(b.opens))
      .map((h) => `${hhmm(h.opens)}–${hhmm(h.closes)}`).join(', ') || t.closed);
  const rows: { label: string; hours: string; today: boolean }[] = [];
  let start = 0;
  for (let d = 1; d <= 7; d++) {
    if (d === 7 || perDay[d] !== perDay[start]) {
      const end = d - 1;
      const label = start === end ? t.weekdays[start] : `${t.short[start]}${end - start === 1 ? `, ` : '–'}${t.short[end]}`;
      rows.push({ label, hours: perDay[start], today: todayWeekday >= start && todayWeekday <= end });
      start = d;
    }
  }
  return { rows, todayText: perDay[todayWeekday] };
}

/* ---------- Daten laden ---------- */

export type Dish = {
  id: string; name: string; description: string; price_cents: number; allergens: string;
  vegetarian: boolean; vegan: boolean; spicy: boolean; number: string | null; image_path: string | null;
};
export type Category = { id: string; name: string; dishes: Dish[] };

export async function loadSite(r: Restaurant, lang: Lang) {
  const [cats, dishes, hours, photos] = await Promise.all([
    query<{ id: string; name: string; name_en: string | null }>(
      'SELECT id, name, name_en FROM menu_categories WHERE restaurant_id = $1 ORDER BY position, name', [r.id]),
    query<Dish & { category_id: string; name_en: string | null; description_en: string | null }>(
      `SELECT id, category_id, name, name_en, description, description_en, price_cents, allergens,
              vegetarian, vegan, spicy, number, image_path
         FROM dishes WHERE restaurant_id = $1 AND available ORDER BY position, name`, [r.id]),
    query<Hour>('SELECT weekday, opens::text, closes::text FROM opening_hours WHERE restaurant_id = $1 ORDER BY weekday, opens', [r.id]),
    query<{ path: string; caption: string }>('SELECT path, caption FROM photos WHERE restaurant_id = $1 ORDER BY position, created_at', [r.id]),
  ]);
  const categories: Category[] = cats.rows
    .map((c) => ({
      id: c.id,
      name: pick(lang, c.name, c.name_en),
      dishes: dishes.rows.filter((d) => d.category_id === c.id).map((d) => ({
        id: d.id, name: pick(lang, d.name, d.name_en), description: pick(lang, d.description, d.description_en),
        price_cents: d.price_cents, allergens: d.allergens, vegetarian: d.vegetarian, vegan: d.vegan, spicy: d.spicy,
        number: d.number, image_path: d.image_path,
      })),
    }))
    .filter((c) => c.dishes.length > 0);
  return { categories, hours: hours.rows, photos: photos.rows };
}

/** Ist das Restaurant an diesem Datum laut Sonder-Schließtag zu? */
export function closedOnDate(r: Restaurant, date: string) {
  return r.closed_on === date;
}

export function mediaUrl(path: string) {
  return '/media/' + path.split('/').map(encodeURIComponent).join('/');
}
