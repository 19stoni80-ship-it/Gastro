import { adminContext } from '@/lib/admin';
import { query } from '@/lib/db';
import { TEXT, viennaNow } from '@/lib/site';
import AdminHeader from '@/components/admin/AdminHeader';
import Switch from '@/components/admin/Switch';
import { saveHours, setClosedDay, setClosedToday } from './actions';

export const metadata = { title: 'Zeiten · Verwaltung' };

export default async function Hours({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { restaurant: r, rid } = await adminContext();
  const { rows } = await query<{ weekday: number; opens: string; closes: string }>(
    `SELECT weekday, to_char(opens, 'HH24:MI') AS opens, to_char(closes, 'HH24:MI') AS closes FROM opening_hours WHERE restaurant_id = $1 ORDER BY weekday, opens`, [rid]);
  const today = viennaNow().date;
  const closedToday = r.closed_on === today;
  const closedLater = r.closed_on && r.closed_on > today ? r.closed_on : '';
  return (
    <>
      <AdminHeader restaurant={r.name} title="Öffnungszeiten" sub="Gelten für Website, Bestellungen und Reservierungen" />
      <main className="a-main a-main--wide">
        {sp.gespeichert && <p className="notice notice--ok" role="status">Öffnungszeiten gespeichert.</p>}
        <div className="a-split a-split--even">
          <Switch label="Heute geschlossen" hint="Die Website zeigt „Heute geschlossen“ und nimmt keine Bestellungen an." initial={closedToday} onChange={setClosedToday} red />
          <form action={setClosedDay} className="a-panel a-closeday">
            <label htmlFor="closed" className="a-label">Einen anderen Tag schließen (z. B. Feiertag)</label>
            <div className="a-inline">
              <input id="closed" type="date" name="date" min={today} defaultValue={closedLater} />
              <button className="a-small">Speichern</button>
              {closedLater && <button className="a-small" name="date" value="">Aufheben</button>}
            </div>
          </form>
        </div>

        <form action={saveHours} className="a-form">
          <div className="a-week">
            {TEXT.de.weekdays.map((day, d) => {
              const w = rows.filter((x) => x.weekday === d);
              return (
                <fieldset key={d} className="a-wday">
                  <legend className="sr-only">{day}</legend>
                  <label className="a-toggle a-wday__head"><input type="checkbox" name={`open-${d}`} defaultChecked={w.length > 0} aria-label={`${day} geöffnet`} /><span>{day}</span><small className="a-wday__closed">Ruhetag</small></label>
                  <div className="a-wday__times">
                    {[1, 2].map((k) => (
                      <div key={k} className="a-trow">
                        <span className="a-trow__l">{k === 1 ? 'Zeit' : 'nach Pause'}</span>
                        <input type="time" name={`o${k}-${d}`} aria-label={`${day}, ${k}. Zeit von`} defaultValue={w[k - 1]?.opens ?? ''} />
                        <span aria-hidden="true">–</span>
                        <input type="time" name={`c${k}-${d}`} aria-label={`${day}, ${k}. Zeit bis`} defaultValue={w[k - 1]?.closes ?? ''} />
                      </div>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>
          <p className="muted small">Mit Mittagspause zwei Zeiten eintragen, z. B. 11:30–14:30 und 17:30–22:00. Sonst „nach Pause“ leer lassen.</p>
          <section className="a-panel">
            <div className="grid2">
              <div className="field"><label htmlFor="note">Hinweis unter den Öffnungszeiten (optional)</label>
                <input id="note" name="hours_note" defaultValue={r.settings.hours_note ?? ''} placeholder="z. B. Küche bis 21:30" /></div>
              <div className="field"><label htmlFor="note_en">Hinweis auf Englisch (optional)</label>
                <input id="note_en" name="hours_note_en" defaultValue={r.settings.hours_note_en ?? ''} /></div>
            </div>
          </section>
          <div className="a-savebar"><button className="btn">Öffnungszeiten speichern</button></div>
        </form>
      </main>
    </>
  );
}
