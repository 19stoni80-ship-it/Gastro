import 'server-only';
import { headers } from 'next/headers';
import { one } from './db';

export type Restaurant = {
  id: string;
  slug: string;
  name: string;
  style: string;
  settings: Record<string, string>;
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
