import { NextResponse, type NextRequest } from 'next/server';
import { bonFor, finish, markSent, nextJob, printerByToken, touch } from '@/lib/printing';
import { colsFor, toEposXml } from '@/lib/receipt';

export const dynamic = 'force-dynamic';

/*
 * Epson Server Direct Print. Der Drucker schickt alle paar Sekunden
 * ConnectionType=GetRequest und bekommt einen Auftrag als ePOS-Print-XML (oder eine leere Antwort).
 * Das Ergebnis kommt mit ConnectionType=SetResponse zurück.
 */

type Ctx = { params: Promise<{ token: string }> };
const XML = { 'Content-Type': 'text/xml; charset=utf-8', 'Cache-Control': 'no-store' };
const attr = (s: string, name: string) => s.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? '';
const tag = (s: string, name: string) => s.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1] ?? '';

export async function POST(req: NextRequest, { params }: Ctx) {
  const p = await printerByToken((await params).token);
  if (!p) return new NextResponse('unbekannter Drucker', { status: 404 });
  const form = new URLSearchParams(await req.text());
  const type = form.get('ConnectionType');

  if (type === 'SetResponse') {
    const res = form.get('ResponseFile') ?? '';
    const ok = attr(res, 'success') === 'true';
    const jobId = tag(res, 'printjobid');
    await touch(p, ok ? 'OK' : `Fehler ${attr(res, 'code') || attr(res, 'status')}`, null);
    await finish(p.id, /^[0-9a-f-]{36}$/i.test(jobId) ? jobId : null, ok, `Drucker meldet ${attr(res, 'code') || 'Fehler'}`);
    return new NextResponse('', { headers: XML });
  }

  await touch(p, 'OK', form.get('ID'));
  const job = await nextJob(p.id);
  if (!job) return new NextResponse('', { headers: XML });
  const lines = await bonFor(job, p);
  if (!lines) { await finish(p.id, job.id, false, 'Bestellung nicht gefunden'); return new NextResponse('', { headers: XML }); }
  await markSent(job.id);
  const body = `<?xml version="1.0" encoding="utf-8"?>
<PrintRequestInfo Version="2.00"><ePOSPrint><Parameter><devid>local_printer</devid><timeout>10000</timeout><printjobid>${job.id}</printjobid></Parameter><PrintData>${toEposXml(lines, colsFor(p.paper), p.copies)}</PrintData></ePOSPrint></PrintRequestInfo>`;
  return new NextResponse(body, { headers: XML });
}
