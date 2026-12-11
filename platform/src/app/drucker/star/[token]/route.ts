import { NextResponse, type NextRequest } from 'next/server';
import { bonFor, finish, markSent, nextJob, printerByToken, touch } from '@/lib/printing';
import { colsFor, toPng, toStarPrnt, toText } from '@/lib/receipt';

export const dynamic = 'force-dynamic';

/*
 * Star CloudPRNT. Der Drucker fragt alle paar Sekunden per POST nach Arbeit,
 * holt einen Auftrag per GET und bestätigt ihn per DELETE (oder GET mit ?delete).
 * Die Adresse enthält einen geheimen Schlüssel pro Drucker.
 */

type Ctx = { params: Promise<{ token: string }> };
const MEDIA = ['application/vnd.star.starprnt', 'image/png', 'text/plain'];

export async function POST(req: NextRequest, { params }: Ctx) {
  const p = await printerByToken((await params).token);
  if (!p) return new NextResponse('unbekannter Drucker', { status: 404 });
  let body: { status?: string; statusCode?: string; printerMAC?: string; jobToken?: string; printingInProgress?: boolean } = {};
  try { body = await req.json(); } catch { /* leerer Abruf */ }
  const code = decodeURIComponent(body.statusCode ?? '200 OK');
  await touch(p, code, body.printerMAC);
  // Drucker meldet Fehler (Papierende, Deckel offen): nichts schicken, später erneut.
  if (body.printingInProgress || !code.startsWith('2')) return NextResponse.json({ jobReady: false });
  const job = await nextJob(p.id);
  if (!job) return NextResponse.json({ jobReady: false });
  return NextResponse.json({ jobReady: true, mediaTypes: MEDIA, jobToken: job.id, deleteMethod: 'DELETE' });
}

export async function GET(req: NextRequest, { params }: Ctx) {
  const p = await printerByToken((await params).token);
  if (!p) return new NextResponse('unbekannter Drucker', { status: 404 });
  const sp = req.nextUrl.searchParams;
  if (sp.has('delete')) return confirm(p.id, sp);
  const job = await nextJob(p.id);
  if (!job) return new NextResponse(null, { status: 404 });
  const lines = await bonFor(job, p);
  if (!lines) { await finish(p.id, job.id, false, 'Bestellung nicht gefunden'); return new NextResponse(null, { status: 404 }); }
  const type = MEDIA.includes(sp.get('type') ?? '') ? sp.get('type')! : MEDIA[0];
  const cols = colsFor(p.paper);
  const data = type === 'image/png' ? await toPng(lines, p.paper)
    : type === 'text/plain' ? Buffer.from(toText(lines, cols).repeat(p.copies))
    : toStarPrnt(lines, cols, p.copies);
  await markSent(job.id);
  return new NextResponse(new Uint8Array(data), {
    headers: { 'Content-Type': type === 'text/plain' ? 'text/plain; charset=utf-8' : type, 'X-Star-Cut': 'partial; feed=true', 'Cache-Control': 'no-store' },
  });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const p = await printerByToken((await params).token);
  if (!p) return new NextResponse('unbekannter Drucker', { status: 404 });
  return confirm(p.id, req.nextUrl.searchParams);
}

async function confirm(printerId: string, sp: URLSearchParams) {
  const code = decodeURIComponent(sp.get('code') ?? '200 OK');
  const token = sp.get('token');
  const jobId = token && /^[0-9a-f-]{36}$/i.test(token) ? token : null;
  await finish(printerId, jobId, code.startsWith('2'), `Drucker meldet ${code}`);
  return new NextResponse(null, { status: 200 });
}
