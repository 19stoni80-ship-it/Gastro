'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminContext, field, parsePrice, updateSettings } from '@/lib/admin';

const refresh = () => { revalidatePath('/verwaltung', 'layout'); revalidatePath('/'); revalidatePath('/en'); };

export async function saveInfo(fd: FormData) {
  const { rid } = await adminContext();
  const email = field(fd, 'email', 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect('/verwaltung/einstellungen?fehler=email');
  const keys = ['kind', 'kind_en', 'tagline', 'tagline_en', 'street', 'city', 'phone'] as const;
  const patch: Record<string, string> = { email };
  for (const k of keys) patch[k] = field(fd, k, 300);
  patch.about = field(fd, 'about', 3000);
  patch.about_en = field(fd, 'about_en', 3000);
  await updateSettings(rid, patch);
  refresh();
  redirect('/verwaltung/einstellungen?gespeichert=angaben');
}

export async function saveOptions(fd: FormData) {
  const { rid } = await adminContext();
  const on = (k: string) => fd.get(k) === 'on';
  const guests = Math.min(50, Math.max(1, Number(fd.get('max_guests')) || 10));
  await updateSettings(rid, {
    reservations: on('reservations'),
    max_guests: guests,
    ordering: on('ordering'),
    delivery: on('delivery'),
    card_payment: on('card_payment'),
    delivery_fee_cents: parsePrice(fd.get('delivery_fee') || '0') ?? 0,
    min_order_cents: parsePrice(fd.get('min_order') || '0') ?? 0,
    delivery_area: field(fd, 'delivery_area', 300),
    delivery_area_en: field(fd, 'delivery_area_en', 300),
  });
  refresh();
  redirect('/verwaltung/einstellungen?gespeichert=optionen');
}
