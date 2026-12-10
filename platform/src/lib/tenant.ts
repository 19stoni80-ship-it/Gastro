import 'server-only';
import { headers } from 'next/headers';
import { one } from './db';
import type { CustomSection } from './sections';

/** Frei einstellbare Angaben eines Restaurants (Spalte restaurants.settings). Felder mit _en sind die englische Fassung. */
export type Settings = {
  kind?: string; kind_en?: string;
  tagline?: string; tagline_en?: string;
  about?: string; about_en?: string;
  street?: string; city?: string; phone?: string; email?: string;
  hours_note?: string; hours_note_en?: string;
  hero_photo?: string;
  reservations?: boolean;      // Tischreservierung anbieten (Standard: ja)
  max_guests?: number;         // größte Gruppe online ohne Tische (Standard: 10)
  res_duration_min?: number;   // so lange ist ein Tisch pro Reservierung belegt (Standard: 120)
  ordering?: boolean;          // Online-Bestellung anbieten (Standard: ja)
  delivery?: boolean;          // auch Lieferung (Standard: nein, nur Abholung)
  delivery_fee_cents?: number;
  min_order_cents?: number;    // Mindestbestellwert für Lieferung
  delivery_area?: string; delivery_area_en?: string;
  card_payment?: boolean;      // Kartenzahlung vor Ort möglich (Standard: ja)
  english?: boolean;           // englische Seite anbieten (Standard: ja)
  layout?: string;             // Gestaltung: bild | klar | elegant (Standard: bild)
  bg?: string;                 // eigene Hintergrundfarbe (#RRGGBB)
  section_order?: string[];    // Reihenfolge der Abschnitte
  hidden_sections?: string[];  // ausgeblendete Abschnitte
  custom1?: CustomSection; custom2?: CustomSection;
  accent?: string;             // eigene Akzentfarbe (#RRGGBB), leer = Farbe des Stils
  lunch_from?: string;         // Tagesmenü gilt ab (Standard 11:00)
  lunch_to?: string;           // Tagesmenü gilt bis (Standard 14:00), danach ausgeblendet
  lunch_week?: boolean;        // ganze Woche auf der Website zeigen (Standard: ja)
};

export type Restaurant = {
  id: string;
  slug: string;
  name: string;
  style: string;
  settings: Settings;
  closed_on: string | null;
};

/** Welches Restaurant gehört zur aufgerufenen Domain? */
export async function restaurantForRequest(): Promise<Restaurant | null> {
  const host = ((await headers()).get('host') || '').toLowerCase().replace(/:\d+$/, '');
  const byDomain = await one<Restaurant>(
    `SELECT r.id, r.slug, r.name, r.style, r.settings, r.closed_on::text
       FROM domains d JOIN restaurants r ON r.id = d.restaurant_id WHERE d.host = $1`,
    [host],
  );
  if (byDomain) return byDomain;
  const slug = process.env.DEFAULT_RESTAURANT_SLUG;
  if (!slug) return null;
  return one<Restaurant>(
    'SELECT id, slug, name, style, settings, closed_on::text FROM restaurants WHERE slug = $1',
    [slug],
  );
}

export async function restaurantById(id: string) {
  return one<Restaurant>('SELECT id, slug, name, style, settings, closed_on::text FROM restaurants WHERE id = $1', [id]);
}
