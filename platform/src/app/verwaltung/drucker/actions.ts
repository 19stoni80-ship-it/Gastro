'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminContext } from '@/lib/admin';
import { one, query } from '@/lib/db';
import { newToken, queueOrder, queueTest } from '@/lib/printing';

const opts = (fd: FormData) => ({
  name: String(fd.get('name') ?? '').trim().slice(0, 60) || 'Küche',
  kind: fd.get('kind') === 'epson' ? 'epson' : 'star',
  paper: fd.get('paper') === '58' ? 58 : 80,
  print_on: fd.get('print_on') === 'accepted' ? 'accepted' : 'new',
  copies: Math.max(1, Math.min(3, Number(fd.get('copies')) || 1)),
});

export async function addPrinter(fd: FormData) {
  const { rid } = await adminContext();
  const o = opts(fd);
  const p = await one<{ id: string }>(
    `INSERT INTO printers (restaurant_id, name, kind, token, paper, print_on, copies) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [rid, o.name, o.kind, newToken(), o.paper, o.print_on, o.copies]);
  redirect(`/verwaltung/drucker?neu=${p!.id}#p-${p!.id}`);
}

export async function savePrinter(fd: FormData) {
  const { rid } = await adminContext();
  const o = opts(fd);
  await query(`UPDATE printers SET name = $3, kind = $4, paper = $5, print_on = $6, copies = $7 WHERE id = $1 AND restaurant_id = $2`,
    [String(fd.get('id')), rid, o.name, o.kind, o.paper, o.print_on, o.copies]);
  redirect('/verwaltung/drucker?gespeichert=1');
}

export async function deletePrinter(fd: FormData) {
  const { rid } = await adminContext();
  await query('DELETE FROM printers WHERE id = $1 AND restaurant_id = $2', [String(fd.get('id')), rid]);
  redirect('/verwaltung/drucker?entfernt=1');
}

export async function testPrint(fd: FormData) {
  const { rid } = await adminContext();
  const p = await one<{ id: string }>('SELECT id FROM printers WHERE id = $1 AND restaurant_id = $2', [String(fd.get('id')), rid]);
  if (p) await queueTest(p.id);
  redirect(`/verwaltung/drucker?test=1#p-${p?.id ?? ''}`);
}

/** Bon einer Bestellung (erneut) drucken, von der Heute-Seite aus. */
export async function reprintOrder(fd: FormData) {
  const { rid } = await adminContext();
  const o = await one<{ id: string }>('SELECT id FROM orders WHERE id = $1 AND restaurant_id = $2', [String(fd.get('id')), rid]);
  if (o) await queueOrder(rid, o.id, 'manual');
  revalidatePath('/verwaltung');
}
