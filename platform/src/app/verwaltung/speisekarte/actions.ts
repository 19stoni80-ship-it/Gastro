'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { adminContext, deleteImage, field, parsePrice, saveImage } from '@/lib/admin';
import { one, pool, query } from '@/lib/db';

const done = () => { revalidatePath('/verwaltung/speisekarte'); revalidatePath('/'); revalidatePath('/en'); };

/* ---------- schnelle Änderungen in der Liste ---------- */

export async function setAvailable(id: string, available: boolean) {
  const { rid } = await adminContext();
  await query('UPDATE dishes SET available = $3 WHERE id = $1 AND restaurant_id = $2', [id, rid, available]);
  done();
}

export async function setPrice(id: string, value: string) {
  const { rid } = await adminContext();
  const cents = parsePrice(value);
  if (cents === null) return { error: 'Bitte einen Preis wie 9,50 eingeben.' };
  await query('UPDATE dishes SET price_cents = $3 WHERE id = $1 AND restaurant_id = $2', [id, rid, cents]);
  done();
  return { ok: true };
}

/* ---------- Gericht anlegen / bearbeiten ---------- */

export type DishState = { error?: string };

export async function saveDish(_: DishState, fd: FormData): Promise<DishState> {
  const { rid } = await adminContext();
  const id = field(fd, 'id', 40);
  const name = field(fd, 'name', 120);
  const price = parsePrice(fd.get('price'));
  const category = field(fd, 'category_id', 40);
  if (!name) return { error: 'Bitte einen Namen eingeben.' };
  if (price === null) return { error: 'Bitte einen Preis wie 9,50 eingeben.' };
  const cat = await one('SELECT 1 FROM menu_categories WHERE id = $1 AND restaurant_id = $2', [category, rid]);
  if (!cat) return { error: 'Bitte eine Kategorie wählen.' };
  const allergens = fd.getAll('allergens').map(String).filter((a) => /^[A-R]$/.test(a)).sort().join(', ');
  const values = [
    name, field(fd, 'name_en', 120) || null, field(fd, 'description', 500), field(fd, 'description_en', 500) || null,
    price, allergens, fd.get('vegetarian') === 'on' || fd.get('vegan') === 'on', fd.get('vegan') === 'on', fd.get('spicy') === 'on',
    fd.get('available') === 'on', field(fd, 'number', 10) || null, category,
  ];

  let image: string | null | undefined;
  const file = fd.get('image');
  if (file instanceof File && file.size > 0) {
    try { image = await saveImage(rid, file, 800); } catch (e) { return { error: (e as Error).message }; }
  }

  if (id) {
    const old = await one<{ image_path: string | null }>('SELECT image_path FROM dishes WHERE id = $1 AND restaurant_id = $2', [id, rid]);
    if (!old) return { error: 'Gericht nicht gefunden.' };
    const removeImage = fd.get('remove_image') === 'on';
    const newImage = image !== undefined ? image : removeImage ? null : old.image_path;
    await query(
      `UPDATE dishes SET name=$3, name_en=$4, description=$5, description_en=$6, price_cents=$7, allergens=$8, vegetarian=$9, vegan=$10,
              spicy=$11, available=$12, number=$13, category_id=$14, image_path=$15 WHERE id = $1 AND restaurant_id = $2`,
      [id, rid, ...values, newImage]);
    if (newImage !== old.image_path) await deleteImage(old.image_path);
  } else {
    await query(
      `INSERT INTO dishes (restaurant_id, name, name_en, description, description_en, price_cents, allergens, vegetarian, vegan, spicy, available, number, category_id, image_path, position)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, (SELECT coalesce(max(position), 0) + 1 FROM dishes WHERE category_id = $13))`,
      [rid, ...values, image ?? null]);
  }
  done();
  redirect('/verwaltung/speisekarte?gespeichert=1');
}

export async function deleteDish(fd: FormData) {
  const { rid } = await adminContext();
  const old = await one<{ image_path: string | null }>('DELETE FROM dishes WHERE id = $1 AND restaurant_id = $2 RETURNING image_path', [field(fd, 'id', 40), rid]);
  await deleteImage(old?.image_path);
  done();
  redirect('/verwaltung/speisekarte?geloescht=1');
}

export async function moveDish(fd: FormData) {
  const { rid } = await adminContext();
  await swapPosition('dishes', field(fd, 'id', 40), rid, fd.get('dir') === 'up', 'category_id');
  done();
}

/* ---------- Kategorien ---------- */

export async function addCategory(fd: FormData) {
  const { rid } = await adminContext();
  const name = field(fd, 'name', 80);
  if (!name) return;
  await query(
    `INSERT INTO menu_categories (restaurant_id, name, name_en, position)
     VALUES ($1, $2, $3, (SELECT coalesce(max(position), 0) + 1 FROM menu_categories WHERE restaurant_id = $1))`,
    [rid, name, field(fd, 'name_en', 80) || null]);
  done();
}

export async function renameCategory(fd: FormData) {
  const { rid } = await adminContext();
  const name = field(fd, 'name', 80);
  if (!name) return;
  await query('UPDATE menu_categories SET name = $3, name_en = $4 WHERE id = $1 AND restaurant_id = $2',
    [field(fd, 'id', 40), rid, name, field(fd, 'name_en', 80) || null]);
  done();
}

export async function deleteCategory(fd: FormData) {
  const { rid } = await adminContext();
  // Nur leere Kategorien löschen, damit keine Gerichte verloren gehen.
  await query(`DELETE FROM menu_categories c WHERE id = $1 AND restaurant_id = $2 AND NOT EXISTS (SELECT 1 FROM dishes d WHERE d.category_id = c.id)`,
    [field(fd, 'id', 40), rid]);
  done();
}

export async function moveCategory(fd: FormData) {
  const { rid } = await adminContext();
  await swapPosition('menu_categories', field(fd, 'id', 40), rid, fd.get('dir') === 'up');
  done();
}

/** Tauscht die Reihenfolge mit dem Nachbarn (oben oder unten). */
async function swapPosition(table: 'dishes' | 'menu_categories', id: string, rid: string, up: boolean, groupCol?: string) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const group = groupCol ? `AND ${groupCol} = (SELECT ${groupCol} FROM ${table} WHERE id = $1)` : '';
    // Positionen erst lückenlos durchnummerieren, dann tauschen.
    const { rows } = await client.query<{ id: string }>(
      `SELECT id FROM ${table} WHERE restaurant_id = $2 ${group} ORDER BY position, name FOR UPDATE`, [id, rid]);
    const i = rows.findIndex((r) => r.id === id);
    const j = up ? i - 1 : i + 1;
    if (i >= 0 && j >= 0 && j < rows.length) {
      [rows[i], rows[j]] = [rows[j], rows[i]];
      for (let k = 0; k < rows.length; k++) await client.query(`UPDATE ${table} SET position = $2 WHERE id = $1`, [rows[k].id, k]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
