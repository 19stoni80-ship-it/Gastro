'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminContext, deleteImage, field, saveImage, updateSettings } from '@/lib/admin';
import { one, query } from '@/lib/db';

const MAX = 40;
const refresh = () => { revalidatePath('/verwaltung/fotos'); revalidatePath('/'); revalidatePath('/en'); };

export async function uploadPhotos(fd: FormData) {
  const { rid } = await adminContext();
  const files = fd.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0);
  const count = (await one<{ n: number }>('SELECT count(*)::int AS n FROM photos WHERE restaurant_id = $1', [rid]))!.n;
  if (!files.length) redirect('/verwaltung/fotos?fehler=leer');
  if (count + files.length > MAX) redirect('/verwaltung/fotos?fehler=viele');
  let ok = 0;
  for (const f of files) {
    try {
      const path = await saveImage(rid, f);
      await query(`INSERT INTO photos (restaurant_id, path, position) VALUES ($1, $2, (SELECT coalesce(max(position), 0) + 1 FROM photos WHERE restaurant_id = $1))`, [rid, path]);
      ok++;
    } catch { /* einzelnes Bild unlesbar: weiter mit den anderen */ }
  }
  refresh();
  redirect(`/verwaltung/fotos?hochgeladen=${ok}${ok < files.length ? `&fehlgeschlagen=${files.length - ok}` : ''}`);
}

export async function updatePhoto(fd: FormData) {
  const { rid, restaurant } = await adminContext();
  const id = field(fd, 'id', 40);
  const p = await one<{ path: string }>('SELECT path FROM photos WHERE id = $1 AND restaurant_id = $2', [id, rid]);
  if (!p) return;
  const act = fd.get('act');
  if (act === 'hero') {
    await updateSettings(rid, { hero_photo: restaurant.settings.hero_photo === p.path ? '' : p.path });
  } else if (act === 'delete') {
    await query('DELETE FROM photos WHERE id = $1 AND restaurant_id = $2', [id, rid]);
    if (restaurant.settings.hero_photo === p.path) await updateSettings(rid, { hero_photo: '' });
    await deleteImage(p.path);
  } else if (act === 'first') {
    await query('UPDATE photos SET position = (SELECT coalesce(min(position), 0) - 1 FROM photos WHERE restaurant_id = $2) WHERE id = $1 AND restaurant_id = $2', [id, rid]);
  } else {
    await query('UPDATE photos SET caption = $3 WHERE id = $1 AND restaurant_id = $2', [id, rid, field(fd, 'caption', 150)]);
  }
  refresh();
}
