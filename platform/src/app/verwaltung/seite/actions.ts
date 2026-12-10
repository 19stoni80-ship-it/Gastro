'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminContext, deleteImage, field, saveImage, updateSettings } from '@/lib/admin';
import { isSectionKey, sectionOrder, type CustomSection } from '@/lib/sections';

const refresh = () => { revalidatePath('/verwaltung', 'layout'); revalidatePath('/'); revalidatePath('/en'); };

export async function setSectionVisible(key: string, visible: boolean) {
  const { rid, restaurant } = await adminContext();
  if (!isSectionKey(key)) return;
  const hidden = new Set(restaurant.settings.hidden_sections ?? []);
  if (visible) hidden.delete(key); else hidden.add(key);
  await updateSettings(rid, { hidden_sections: [...hidden] });
  refresh();
}

export async function moveSection(fd: FormData) {
  const { rid, restaurant } = await adminContext();
  const key = field(fd, 'key', 20);
  const order = sectionOrder(restaurant.settings.section_order);
  const i = order.indexOf(key as never);
  const j = fd.get('dir') === 'up' ? i - 1 : i + 1;
  if (i >= 0 && j >= 0 && j < order.length) {
    [order[i], order[j]] = [order[j], order[i]];
    await updateSettings(rid, { section_order: order });
  }
  refresh();
}

export async function saveCustom(fd: FormData) {
  const { rid, restaurant } = await adminContext();
  const n = field(fd, 'n', 1);
  if (n !== '1' && n !== '2') redirect('/verwaltung/seite');
  const key = `custom${n}` as 'custom1' | 'custom2';
  const old: CustomSection = restaurant.settings[key] ?? {};
  const until = field(fd, 'until', 10);
  const c: CustomSection = {
    title: field(fd, 'title', 120), title_en: field(fd, 'title_en', 120),
    text: field(fd, 'text', 4000), text_en: field(fd, 'text_en', 4000),
    button_label: field(fd, 'button_label', 60), button_label_en: field(fd, 'button_label_en', 60),
    button_url: field(fd, 'button_url', 300), until: /^\d{4}-\d{2}-\d{2}$/.test(until) ? until : '',
    image: old.image,
  };
  const file = fd.get('image');
  if (file instanceof File && file.size > 0) {
    try {
      c.image = await saveImage(rid, file);
    } catch {
      redirect(`/verwaltung/seite/${n}?fehler=bild`);
    }
  } else if (fd.get('remove_image') === 'on') {
    c.image = '';
  }
  if (c.image !== old.image) await deleteImage(old.image);
  await updateSettings(rid, { [key]: c });
  refresh();
  redirect('/verwaltung/seite?gespeichert=1');
}
