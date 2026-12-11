'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminContext, field, parsePrice, updateSettings } from '@/lib/admin';
import { query } from '@/lib/db';
import { PRESETS } from '@/lib/site';
import { contrast, isHex } from '@/lib/color';
import { LAYOUTS } from '@/lib/sections';

const refresh = () => { revalidatePath('/verwaltung', 'layout'); revalidatePath('/'); revalidatePath('/en'); };

export async function saveInfo(fd: FormData) {
  const { rid } = await adminContext();
  const email = field(fd, 'email', 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect('/verwaltung/einstellungen/angaben?fehler=email');
  const keys = ['kind', 'kind_en', 'tagline', 'tagline_en', 'street', 'city', 'phone'] as const;
  const patch: Record<string, string> = { email };
  for (const k of keys) patch[k] = field(fd, k, 300);
  patch.about = field(fd, 'about', 3000);
  patch.about_en = field(fd, 'about_en', 3000);
  await updateSettings(rid, patch);
  refresh();
  redirect('/verwaltung/einstellungen/angaben?gespeichert=1');
}

export async function saveOptions(fd: FormData) {
  const { rid } = await adminContext();
  const on = (k: string) => fd.get(k) === 'on';
  const guests = Math.min(50, Math.max(1, Number(fd.get('max_guests')) || 10));
  await updateSettings(rid, {
    reservations: true,   // Ein/Aus jetzt über „Abschnitte der Website“
    ordering: true,
    max_guests: guests,
    delivery: on('delivery'),
    card_payment: on('card_payment'),
    delivery_fee_cents: parsePrice(fd.get('delivery_fee') || '0') ?? 0,
    min_order_cents: parsePrice(fd.get('min_order') || '0') ?? 0,
    delivery_area: field(fd, 'delivery_area', 300),
    delivery_area_en: field(fd, 'delivery_area_en', 300),
  });
  refresh();
  redirect('/verwaltung/einstellungen/bestellung?gespeichert=1');
}

export async function saveLook(fd: FormData) {
  const { rid } = await adminContext();
  const style = field(fd, 'style', 20);
  if (!PRESETS[style]) redirect('/verwaltung/einstellungen/aussehen?fehler=stil');
  const own = fd.get('own_color') === 'on';
  const accent = field(fd, 'accent', 7);
  const ownBg = fd.get('own_bg') === 'on';
  const bg = field(fd, 'bg', 7);
  if (ownBg && !isHex(bg)) redirect('/verwaltung/einstellungen/aussehen?fehler=farbe');
  const bgEff = ownBg ? bg : PRESETS[style].bg;
  if (own && (!isHex(accent) || contrast(accent, bgEff) < 3)) redirect('/verwaltung/einstellungen/aussehen?fehler=farbe');
  await query('UPDATE restaurants SET style = $2 WHERE id = $1', [rid, style]);
  const layout = field(fd, 'layout', 10);
  await updateSettings(rid, { accent: own ? accent : '', bg: ownBg ? bg.toUpperCase() : '', layout: (LAYOUTS as readonly string[]).includes(layout) ? layout : 'bild' });
  refresh();
  redirect('/verwaltung/einstellungen/aussehen?gespeichert=1');
}
