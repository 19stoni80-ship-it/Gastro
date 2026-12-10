import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { requireRestaurantSession } from './auth';
import { query } from './db';
import { restaurantById, type Settings } from './tenant';

/** Angemeldeter Wirt (oder Plattform-Admin in dessen Verwaltung) und sein Restaurant. */
export async function adminContext() {
  const session = await requireRestaurantSession();
  const restaurant = (await restaurantById(session.restaurantId))!;
  return { session, restaurant, rid: session.restaurantId };
}

export async function updateSettings(rid: string, patch: Partial<Settings>) {
  await query('UPDATE restaurants SET settings = settings || $2::jsonb WHERE id = $1', [rid, JSON.stringify(patch)]);
}

export const uploadRoot = () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || 'uploads');

/** Speichert ein hochgeladenes Bild verkleinert als WebP. Gibt den Pfad relativ zu UPLOAD_DIR zurück. */
export async function saveImage(rid: string, file: File, maxSize = 1600) {
  if (!file || file.size === 0) throw new Error('Kein Bild ausgewählt.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Das Bild ist zu groß (höchstens 15 MB).');
  const sharp = (await import('sharp')).default;
  let out: Buffer;
  try {
    out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: maxSize, height: maxSize, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new Error('Diese Datei ist kein Bild, das wir lesen können. Bitte ein Foto (JPG, PNG, HEIC als JPG) wählen.');
  }
  const rel = `${rid}/${crypto.randomBytes(12).toString('hex')}.webp`;
  await fs.mkdir(path.join(uploadRoot(), rid), { recursive: true });
  await fs.writeFile(path.join(uploadRoot(), rel), out);
  return rel;
}

export async function deleteImage(rel: string | null | undefined) {
  if (!rel || !/^[0-9a-f-]{36}\/[0-9a-f]{24}\.webp$/.test(rel)) return;
  await fs.rm(path.join(uploadRoot(), rel), { force: true });
}

/** Preis aus Eingabe wie "9,50" oder "9.5" in Cent; null wenn ungültig. */
export function parsePrice(v: FormDataEntryValue | null) {
  const s = String(v ?? '').trim().replace(/\s|€/g, '').replace(',', '.');
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

export const field = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
