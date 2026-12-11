import { adminContext } from '@/lib/admin';
import { appUrl } from '@/lib/auth';
import { printersOf, recentJobs, type Printer } from '@/lib/printing';
import { SAMPLE_ORDER, colsFor, layout, orderBon } from '@/lib/receipt';
import AdminHeader from '@/components/admin/AdminHeader';
import CopyField from '@/components/admin/CopyField';
import { addPrinter, deletePrinter, savePrinter, testPrint } from './actions';

export const metadata = { title: 'Bondrucker · Verwaltung' };
export const dynamic = 'force-dynamic';

const KIND = { star: 'Star (CloudPRNT)', epson: 'Epson (Server Direct Print)' };
const JOB = { queued: ['wartet', 'a-chip--amber'], sent: ['wird gedruckt', 'a-chip--blue'], done: ['gedruckt', 'a-chip--ok'], failed: ['fehlgeschlagen', 'a-chip--bad'] } as const;

function seen(p: Printer) {
  if (!p.last_seen) return 'hat sich noch nie gemeldet';
  const d = new Date(p.last_seen);
  return 'zuletzt ' + new Intl.DateTimeFormat('de-AT', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Vienna' }).format(d) + ' Uhr';
}

function Options({ p }: { p?: Printer }) {
  const sel = (n: string, v: string) => ({ name: n, defaultValue: v });
  return (
    <>
      <div className="field"><label htmlFor={`name-${p?.id ?? 'neu'}`}>Name</label><input id={`name-${p?.id ?? 'neu'}`} name="name" defaultValue={p?.name ?? 'Küche'} required /></div>
      <div className="a-grid2">
        <div className="field"><label htmlFor={`kind-${p?.id ?? 'neu'}`}>Hersteller</label>
          <select id={`kind-${p?.id ?? 'neu'}`} {...sel('kind', p?.kind ?? 'star')}><option value="star">Star (CloudPRNT)</option><option value="epson">Epson (Server Direct Print)</option></select></div>
        <div className="field"><label htmlFor={`paper-${p?.id ?? 'neu'}`}>Papierbreite</label>
          <select id={`paper-${p?.id ?? 'neu'}`} {...sel('paper', String(p?.paper ?? 80))}><option value="80">80 mm</option><option value="58">58 mm</option></select></div>
        <div className="field"><label htmlFor={`on-${p?.id ?? 'neu'}`}>Drucken, wenn …</label>
          <select id={`on-${p?.id ?? 'neu'}`} {...sel('print_on', p?.print_on ?? 'new')}><option value="new">die Bestellung eingeht</option><option value="accepted">Sie die Bestellung annehmen</option></select></div>
        <div className="field"><label htmlFor={`copies-${p?.id ?? 'neu'}`}>Anzahl Bons</label>
          <select id={`copies-${p?.id ?? 'neu'}`} {...sel('copies', String(p?.copies ?? 1))}><option value="1">1</option><option value="2">2 (z. B. Küche + Fahrer)</option><option value="3">3</option></select></div>
      </div>
    </>
  );
}

function Setup({ p }: { p: Printer }) {
  return p.kind === 'star' ? (
    <ol className="a-steps">
      <li>Drucker per Netzwerkkabel oder WLAN mit dem Internet verbinden und einschalten.</li>
      <li>Die IP-Adresse des Druckers im Browser öffnen (steht auf dem Selbsttest-Bon: Knopf FEED beim Einschalten gedrückt halten).</li>
      <li>Anmelden (Benutzer <b>root</b>, Passwort <b>public</b>, falls nicht geändert) und <b>CloudPRNT</b> öffnen.</li>
      <li>CloudPRNT einschalten, oben stehende Adresse als <b>Server URL</b> eintragen, Abfrage alle <b>5 Sekunden</b>.</li>
      <li>Speichern, Drucker neu starten lassen und hier <b>Testdruck</b> drücken.</li>
    </ol>
  ) : (
    <ol className="a-steps">
      <li>Drucker per Netzwerkkabel oder WLAN mit dem Internet verbinden und einschalten.</li>
      <li>Die IP-Adresse des Druckers im Browser öffnen (EpsonNet Config) und anmelden.</li>
      <li>Unter <b>Server Direct Print</b> einschalten und oben stehende Adresse als <b>URL</b> eintragen, Intervall <b>5 Sekunden</b>.</li>
      <li>Speichern, Drucker neu starten lassen und hier <b>Testdruck</b> drücken.</li>
    </ol>
  );
}

export default async function Printers({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r, rid } = await adminContext();
  const [printers, jobs] = await Promise.all([printersOf(rid), recentJobs(rid)]);
  const paper = printers[0]?.paper ?? 80;
  const preview = layout(orderBon(SAMPLE_ORDER, r.name), colsFor(paper));

  return (
    <>
      <AdminHeader restaurant={r.name} title="Bondrucker" back="/verwaltung/einstellungen" sub="Bestellungen kommen automatisch aus dem Drucker" />
      <main className="a-main a-main--wide">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Drucker gespeichert.</p>}
        {sp.entfernt && <p className="notice notice--ok" role="status">Drucker entfernt.</p>}
        {sp.test && <p className="notice notice--ok" role="status">Testdruck geschickt. Der Drucker holt ihn bei der nächsten Abfrage ab (meist innerhalb weniger Sekunden).</p>}
        {sp.neu && <p className="notice notice--ok" role="status">Drucker angelegt. Jetzt die Adresse unten im Drucker eintragen.</p>}

        <div className="a-split">
          <div className="a-col">
            {printers.map((p) => (
              <section key={p.id} id={`p-${p.id}`} className="a-panel a-printer">
                <div className="a-printer__top">
                  <span className={`a-printer__dot${p.online ? ' is-on' : ''}`} aria-hidden="true" />
                  <div className="a-printer__t">
                    <h2>{p.name}</h2>
                    <small>{KIND[p.kind]} · {p.paper} mm · {p.online ? 'verbunden' : 'nicht verbunden'}, {seen(p)}{p.last_status && !p.last_status.startsWith('2') && p.last_status !== 'OK' ? ` · Meldung: ${p.last_status}` : ''}</small>
                  </div>
                  <form action={testPrint}><input type="hidden" name="id" value={p.id} /><button className="btn btn--small">Testdruck</button></form>
                </div>
                <p className="muted small">Druckt {p.copies > 1 ? `${p.copies} Bons` : 'einen Bon'}, {p.print_on === 'new' ? 'sobald eine Bestellung eingeht' : 'sobald Sie eine Bestellung annehmen'}.</p>
                <details className="a-details" open={!p.last_seen || sp.neu === p.id}>
                  <summary>Einrichtung am Drucker</summary>
                  <CopyField id={`url-${p.id}`} label="Adresse für den Drucker" value={appUrl(`/drucker/${p.kind}/${p.token}`)} />
                  <p className="muted small">Diese Adresse ist geheim und gehört nur zu diesem Drucker. Wer sie kennt, kann Ihre Bons abholen.</p>
                  <Setup p={p} />
                </details>
                <details className="a-details">
                  <summary>Einstellungen ändern</summary>
                  <form action={savePrinter} className="a-form">
                    <input type="hidden" name="id" value={p.id} />
                    <Options p={p} />
                    <button className="btn btn--small">Speichern</button>
                  </form>
                  <form action={deletePrinter}><input type="hidden" name="id" value={p.id} /><button className="a-link-danger">Drucker entfernen</button></form>
                </details>
              </section>
            ))}

            <section className="a-panel">
              <details className="a-details" open={printers.length === 0}>
                <summary className="a-panel__h">{printers.length ? '+ Weiteren Drucker hinzufügen' : 'Drucker hinzufügen'}</summary>
                {printers.length === 0 && <p className="muted">Ein Bondrucker mit Cloud-Funktion holt neue Bestellungen selbst ab und druckt sie. Kein Computer und kein Tablet nötig, nur Strom und Internet.</p>}
                <form action={addPrinter} className="a-form">
                  <Options />
                  <button className="btn">Drucker anlegen</button>
                </form>
                <p className="muted small">Geeignet sind zum Beispiel Star mC-Print3, TSP143IV oder TSP650II mit CloudPRNT sowie Epson TM-m30III oder TM-T88VII mit Server Direct Print.</p>
              </details>
            </section>

            {jobs.length > 0 && (
              <section className="a-panel">
                <h2 className="a-panel__h">Letzte Druckaufträge</h2>
                <ul className="a-jobs">
                  {jobs.map((j) => (
                    <li key={j.id}>
                      <span>{j.kind === 'test' ? 'Testdruck' : `Bestellung Nr. ${j.number}`}<small>{j.printer} · {j.created}{j.done ? ` · gedruckt ${j.done}` : ''}{j.error && j.status !== 'done' ? ` · ${j.error}` : ''}</small></span>
                      <span className={`a-chip ${JOB[j.status as keyof typeof JOB]?.[1] ?? ''}`}>{JOB[j.status as keyof typeof JOB]?.[0] ?? j.status}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="a-panel a-bonwrap">
            <h2 className="a-panel__h">So sieht ein Bon aus</h2>
            <div className="a-bon" style={{ ['--cols' as string]: colsFor(paper) }} aria-label="Beispielbon">
              {preview.map((row, i) => 'feed' in row
                ? <div key={i} style={{ height: `${row.feed * 1.3}em` }} />
                : <div key={i} className={`${row.bold ? 'b' : ''}${row.big ? ' big' : ''}`}>{row.s || ' '}</div>)}
            </div>
            <p className="muted small">Beispiel mit {paper} mm Papier. Große Schrift für das Wichtigste: Art, Nummer, Uhrzeit, Summe und Lieferadresse.</p>
          </aside>
        </div>
      </main>
    </>
  );
}
