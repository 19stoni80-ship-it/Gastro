import { adminContext } from '@/lib/admin';
import { query } from '@/lib/db';
import { viennaNow } from '@/lib/site';
import { addDays, lunchFrom, lunchTo, menusBetween, mondayOf, weekDays } from '@/lib/lunch';
import AdminHeader from '@/components/admin/AdminHeader';
import { copyLastWeek, saveLunchSettings, saveWeek } from './actions';

export const metadata = { title: 'Tagesmenü · Verwaltung' };

const DAY = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const short = (d: string) => new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
const price = (c: number) => (c / 100).toFixed(2).replace('.', ',');

export default async function Lunch({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r, rid } = await adminContext();
  const today = viennaNow().date;
  const monday = mondayOf(/^\d{4}-\d{2}-\d{2}$/.test(sp.woche ?? '') ? sp.woche : today);
  const days = weekDays(monday);
  const [menus, prev, dishes] = await Promise.all([
    menusBetween(rid, monday, addDays(monday, 6)),
    menusBetween(rid, addDays(monday, -7), addDays(monday, -1)),
    query<{ name: string }>('SELECT DISTINCT name FROM dishes WHERE restaurant_id = $1 ORDER BY name', [rid]),
  ]);
  const lastPrice = [...menus, ...prev].at(-1)?.price_cents;
  const missing = new Set((sp.preis ?? '').split(','));
  const pastWeek = addDays(monday, 4) < today;

  return (
    <>
      <AdminHeader restaurant={r.name} title="Tagesmenü" sub={`Mittagszeit ${lunchFrom(r)}–${lunchTo(r)} Uhr`} />
      <main className="a-main a-main--wide">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Tagesmenü gespeichert. Die Website zeigt es zur Mittagszeit.</p>}
        {sp.preis && <p className="notice notice--error" role="alert">Bitte für die markierten Tage einen Menüpreis eintragen.</p>}
        {sp.kopiert && <p className="notice notice--ok" role="status">{sp.kopiert === '0' ? 'Nichts kopiert: Die Vorwoche ist leer oder die Tage sind schon ausgefüllt.' : `${sp.kopiert} ${sp.kopiert === '1' ? 'Tag' : 'Tage'} aus der Vorwoche übernommen. Jetzt anpassen und speichern.`}</p>}
        {sp.zeiten && <p className="notice notice--ok" role="status">Einstellungen gespeichert.</p>}

        <nav className="a-weeknav" aria-label="Woche wählen">
          <a className="a-small" href={`/verwaltung/tagesmenue?woche=${addDays(monday, -7)}`} aria-label="Vorige Woche">‹</a>
          <strong>Woche {short(monday)} – {short(addDays(monday, 4))}</strong>
          <a className="a-small" href={`/verwaltung/tagesmenue?woche=${addDays(monday, 7)}`} aria-label="Nächste Woche">›</a>
        </nav>

        {prev.length > 0 && menus.length < 5 && !pastWeek && (
          <form action={copyLastWeek}>
            <input type="hidden" name="week" value={monday} />
            <button className="a-small" style={{ width: '100%' }}>Letzte Woche kopieren</button>
          </form>
        )}

        <form action={saveWeek} className="a-form">
          <div className="a-lunchweek">
          <input type="hidden" name="week" value={monday} />
          <datalist id="speisen">{dishes.rows.map((d) => <option key={d.name} value={d.name} />)}</datalist>
          {days.map((day, i) => {
            const m = menus.find((x) => x.day === day);
            const isToday = day === today;
            return (
              day < today ? (
                <div key={day} className="a-lunchpast">
                  <strong>{DAY[i]}, {short(day)}</strong>
                  <span>{m ? [m.starter, m.mains.map((x) => x.name).join(' / ')].filter(Boolean).join(' · ') : 'kein Menü'}</span>
                  <span className="a-lunchpast__tag">vorbei</span>
                </div>
              ) :
              <fieldset key={day} className={'a-panel a-lunchday' + (isToday ? ' is-today' : '')}>
                <legend className="a-lunchday__h">{DAY[i]}, {short(day)}{isToday && <span className="a-chip a-chip--new">heute</span>}</legend>
                <div className="field"><label htmlFor={`${day}_starter`}>Suppe oder Vorspeise</label>
                  <input id={`${day}_starter`} name={`${day}_starter`} list="speisen" defaultValue={m?.starter} placeholder="z. B. Frittatensuppe" /></div>
                {[1, 2, 3].map((n) => (
                  <div className="field" key={n}><label htmlFor={`${day}_main${n}`}>Hauptspeise {n}{n > 1 ? ' (optional)' : ''}</label>
                    <input id={`${day}_main${n}`} name={`${day}_main${n}`} list="speisen" defaultValue={m?.mains[n - 1]?.name} /></div>
                ))}
                <div className="grid2">
                  <div className="field"><label htmlFor={`${day}_dessert`}>Dessert (optional)</label>
                    <input id={`${day}_dessert`} name={`${day}_dessert`} list="speisen" defaultValue={m?.dessert} /></div>
                  <div className="field"><label htmlFor={`${day}_price`}>Menüpreis in Euro</label>
                    <input id={`${day}_price`} name={`${day}_price`} inputMode="decimal" placeholder="12,90" aria-invalid={missing.has(day) || undefined}
                      defaultValue={m ? price(m.price_cents) : lastPrice !== undefined ? price(lastPrice) : ''} /></div>
                </div>
              </fieldset>
            );
          })}
          </div>
          <p className="muted small">Ein Tag ohne Hauptspeise erscheint nicht auf der Website. Gerichte aus der Speisekarte werden beim Tippen vorgeschlagen.</p>
          <div className="a-savebar"><button className="btn">Woche speichern</button></div>
        </form>

        <details className="a-more">
          <summary>Mittagszeit: {lunchFrom(r)}–{lunchTo(r)} Uhr</summary>
          <form action={saveLunchSettings} className="a-form">
            <input type="hidden" name="week" value={monday} />
            <div className="grid2">
              <div className="field"><label htmlFor="lunch_from">Gilt ab</label><input id="lunch_from" name="lunch_from" type="time" step={900} defaultValue={lunchFrom(r)} /></div>
              <div className="field"><label htmlFor="lunch_to">Gilt bis</label><input id="lunch_to" name="lunch_to" type="time" step={900} defaultValue={lunchTo(r)} /></div>
            </div>
            <label className="a-check"><input type="checkbox" name="lunch_week" defaultChecked={r.settings.lunch_week !== false} /> Auf der Website auch die ganze Woche zeigen</label>
            <p className="muted small">Nach der Mittagszeit verschwindet das Tagesmenü von der Website.</p>
            <button className="a-small">Speichern</button>
          </form>
        </details>
      </main>
    </>
  );
}
