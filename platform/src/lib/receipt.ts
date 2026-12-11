import 'server-only';
import sharp from 'sharp';

/**
 * Bon für Küche/Theke: einmal als Zeilen beschrieben, dann ausgegeben als
 * StarPRNT-Befehle, Epson ePOS-Print XML, PNG-Bild oder Text.
 */
export type Ln =
  | { t: string; align?: 'l' | 'c' | 'r'; bold?: boolean; big?: boolean }
  | { cols: [string, string]; bold?: boolean; big?: boolean }
  | { rule: true }
  | { feed: number };

export type BonOrder = {
  number: number; mode: 'pickup' | 'delivery'; wanted: string | null; created: string; day: string; payment: string;
  items: { qty: number; name: string; number: string | null; price_cents: number }[];
  subtotal_cents: number; fee_cents: number; total_cents: number;
  customer: { name: string; phone: string; street?: string; city?: string; note?: string };
};

export const colsFor = (paper: number) => (paper === 58 ? 32 : 48);
const eur = (c: number) => (c / 100).toFixed(2).replace('.', ',');

export function orderBon(o: BonOrder, restaurant: string, opts: { copy?: boolean } = {}): Ln[] {
  const delivery = o.mode === 'delivery';
  const L: Ln[] = [];
  if (opts.copy) L.push({ t: '*** KOPIE ***', align: 'c', bold: true });
  L.push({ t: delivery ? 'LIEFERUNG' : 'ABHOLUNG', align: 'c', bold: true, big: true });
  L.push({ t: `Bestellung Nr. ${o.number}`, align: 'c', bold: true, big: true });
  L.push({ t: o.wanted ? `für ${o.wanted} Uhr` : 'so bald wie möglich', align: 'c', bold: true, big: true });
  L.push({ t: `Eingang ${o.day.split('-').reverse().join('.')} ${o.created} Uhr`, align: 'c' });
  L.push({ rule: true });
  for (const i of o.items) L.push({ cols: [`${i.qty} x ${i.number ? i.number + ' ' : ''}${i.name}`, eur(i.qty * i.price_cents)], bold: true });
  L.push({ rule: true });
  if (o.fee_cents) {
    L.push({ cols: ['Zwischensumme', eur(o.subtotal_cents)] });
    L.push({ cols: ['Liefergebühr', eur(o.fee_cents)] });
  }
  L.push({ cols: ['SUMME EUR', eur(o.total_cents)], bold: true, big: true });
  L.push({ t: o.payment === 'card' ? 'Zahlung: KARTE' : 'Zahlung: BAR', bold: true });
  L.push({ rule: true });
  L.push({ t: o.customer.name, bold: true });
  L.push({ t: `Tel. ${o.customer.phone}` });
  if (delivery) {
    L.push({ t: o.customer.street ?? '', bold: true, big: true });
    L.push({ t: o.customer.city ?? '', bold: true });
  }
  if (o.customer.note) { L.push({ feed: 1 }); L.push({ t: `Anmerkung: ${o.customer.note}`, bold: true }); }
  L.push({ feed: 1 });
  L.push({ t: `${restaurant} · Online-Bestellung`, align: 'c' });
  return L;
}

export function testBon(restaurant: string, printer: string): Ln[] {
  const now = new Intl.DateTimeFormat('de-AT', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Vienna' }).format(new Date());
  return [
    { t: 'TESTDRUCK', align: 'c', bold: true, big: true },
    { t: restaurant, align: 'c', bold: true },
    { t: printer, align: 'c' },
    { t: now, align: 'c' },
    { rule: true },
    { t: 'Der Drucker ist richtig verbunden.' },
    { t: 'Neue Bestellungen werden ab jetzt automatisch gedruckt.' },
    { t: 'Umlaute: ä ö ü Ä Ö Ü ß €' },
  ];
}

/* ---------- Text umbrechen und ausrichten ---------- */

function wrap(s: string, w: number): string[] {
  const out: string[] = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      if (!word) continue;
      let wd = word;
      while (wd.length > w) { if (line) { out.push(line); line = ''; } out.push(wd.slice(0, w)); wd = wd.slice(w); }
      if (!line) line = wd; else if (line.length + 1 + wd.length <= w) line += ' ' + wd; else { out.push(line); line = wd; }
    }
    out.push(line);
  }
  return out;
}

/** Zeilen als fertige Textzeilen (mit Breite in Zeichen), für alle Ausgaben gleich. */
export type Row = { s: string; bold: boolean; big: boolean } | { feed: number };
export function layout(lines: Ln[], cols: number): Row[] {
  const rows: Row[] = [];
  for (const l of lines) {
    if ('rule' in l) { rows.push({ s: '-'.repeat(cols), bold: false, big: false }); continue; }
    if ('feed' in l) { rows.push({ feed: l.feed }); continue; }
    const big = !!l.big, bold = !!l.bold, w = big ? Math.floor(cols / 2) : cols;
    if ('cols' in l) {
      const [a, b] = l.cols;
      const parts = wrap(a, Math.max(8, w - b.length - 1));
      parts.forEach((p, k) => rows.push({ s: k === parts.length - 1 ? p + ' '.repeat(Math.max(1, w - p.length - b.length)) + b : p, bold, big }));
      continue;
    }
    for (const p of wrap(l.t, w)) {
      const pad = w - p.length;
      const s = l.align === 'c' ? ' '.repeat(Math.floor(pad / 2)) + p : l.align === 'r' ? ' '.repeat(pad) + p : p;
      rows.push({ s, bold, big });
    }
  }
  return rows;
}

/* ---------- Ausgabe: Text ---------- */

export const toText = (lines: Ln[], cols: number) =>
  layout(lines, cols).map((r) => ('feed' in r ? '\n'.repeat(r.feed - 1) : r.s)).join('\n') + '\n\n\n';

/* ---------- Ausgabe: StarPRNT (Star Line Mode) ---------- */

const CP1252: Record<string, number> = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };
function cp1252(s: string): number[] {
  const out: number[] = [];
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (CP1252[ch]) out.push(CP1252[ch]);
    else if (c < 0x80 || (c >= 0xa0 && c <= 0xff)) out.push(c);
    else if (ch === '·') out.push(0xb7);
    else out.push(0x3f); // ?
  }
  return out;
}

export function toStarPrnt(lines: Ln[], cols: number, copies = 1): Buffer {
  const ESC = 0x1b, GS = 0x1d;
  const one: number[] = [ESC, 0x40, ESC, GS, 0x74, 32]; // Initialisieren, Codepage 1252
  for (const r of layout(lines, cols)) {
    if ('feed' in r) { for (let i = 0; i < r.feed; i++) one.push(0x0a); continue; }
    one.push(ESC, 0x69, r.big ? 1 : 0, r.big ? 1 : 0); // Größe
    one.push(ESC, r.bold ? 0x45 : 0x46); // fett an/aus
    one.push(...cp1252(r.s.replace(/\s+$/, '')), 0x0a);
  }
  one.push(ESC, 0x69, 0, 0, ESC, 0x46, 0x0a, 0x0a, ESC, 0x64, 0x03); // zurücksetzen, Vorschub, Teilschnitt
  const all: number[] = [];
  for (let i = 0; i < copies; i++) all.push(...one);
  return Buffer.from(all);
}

/* ---------- Ausgabe: Epson ePOS-Print XML ---------- */

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function toEposXml(lines: Ln[], cols: number, copies = 1): string {
  let body = '<text lang="en" smooth="true"/>';
  for (const r of layout(lines, cols)) {
    if ('feed' in r) { body += `<feed line="${r.feed}"/>`; continue; }
    const s = r.s.replace(/€/g, 'EUR').replace(/[„“”]/g, '"').replace(/–/g, '-').replace(/\s+$/, '');
    body += `<text dw="${r.big}" dh="${r.big}" em="${r.bold}"/><text>${xml(s)}&#10;</text>`;
  }
  body += '<text dw="false" dh="false" em="false"/><feed line="3"/><cut type="feed"/>';
  return `<epos-print xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print">${body.repeat(copies)}</epos-print>`;
}

/* ---------- Ausgabe: PNG (für alle Star-Modelle und als Vorschau) ---------- */

export async function toPng(lines: Ln[], paper: number): Promise<Buffer> {
  const cols = colsFor(paper);
  const width = paper === 58 ? 384 : 576; // Druckbreite in Punkten (203 dpi)
  const fs = width / cols / 0.602; // Monospace: Zeichenbreite ≈ 0,6 em
  let y = 10, svg = '';
  for (const r of layout(lines, cols)) {
    if ('feed' in r) { y += r.feed * fs * 1.3; continue; }
    const size = r.big ? fs * 2 : fs;
    y += size * 1.15;
    svg += `<text x="0" y="${y.toFixed(1)}" font-size="${size.toFixed(1)}"${r.bold ? ' font-weight="bold"' : ''} xml:space="preserve">${xml(r.s)}</text>`;
    y += size * 0.2;
  }
  const h = Math.ceil(y + 30);
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}"><rect width="100%" height="100%" fill="#fff"/><g font-family="DejaVu Sans Mono, monospace" fill="#000">${svg}</g></svg>`;
  return sharp(Buffer.from(doc)).png().toBuffer();
}

/** Beispielbestellung für die Vorschau in der Verwaltung. */
export const SAMPLE_ORDER: BonOrder = {
  number: 42, mode: 'delivery', wanted: '18:30', created: '17:52', day: '2026-12-11', payment: 'cash',
  items: [
    { qty: 2, name: 'Pizza Margherita', number: '12', price_cents: 1050 },
    { qty: 1, name: 'Spaghetti Carbonara mit extra Parmesan', number: '23', price_cents: 1290 },
    { qty: 2, name: 'Tiramisù', number: null, price_cents: 590 },
  ],
  subtotal_cents: 4620, fee_cents: 300, total_cents: 4920,
  customer: { name: 'Maria Huber', phone: '0664 1234567', street: 'Hauptstraße 12/3', city: '8010 Graz', note: 'Bitte zweimal läuten, 2. Stock' },
};
