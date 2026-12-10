import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const B = 'http://localhost:3000'; const b = await chromium.launch();
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const errs = [];
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => errs.push(e.message));
const site = async () => (await fetch(B + '/')).text();
const post = (fn) => Promise.all([p.waitForResponse((r) => r.request().method() === 'POST'), fn()]).then(() => p.waitForTimeout(600));
await p.goto(B + '/login');
await p.getByLabel('E-Mail').fill('wirt@example.com'); await p.getByLabel('Passwort', { exact: true }).fill('bella-vista-pw');
await p.getByRole('button', { name: 'Anmelden' }).click(); await p.waitForURL(B + '/verwaltung');
await p.goto(B + '/verwaltung/einstellungen');
await p.getByRole('link', { name: /Abschnitte der Website/ }).click(); await p.waitForURL(/seite/);
// ausblenden
await post(() => p.getByRole('switch', { name: 'Fotos' }).click());
ok(!(await site()).includes('id="fotos"'), 'Fotos ausgeblendet');
await post(() => p.getByRole('switch', { name: 'Fotos' }).click());
ok((await site()).includes('id="fotos"'), 'Fotos wieder eingeblendet');
// verschieben: Reservierung ganz nach oben
for (let i = 0; i < 8; i++) {
  const up = p.getByRole('button', { name: 'Tischreservierung nach oben' });
  if (await up.isDisabled()) break;
  await post(() => up.click());
}
let html = await site();
ok(html.indexOf('id="reservieren"') < html.indexOf('id="speisekarte"'), 'Reservierung steht vor der Speisekarte');
// eigener Abschnitt
await p.getByRole('link', { name: 'Eigenen Abschnitt 1 bearbeiten' }).click();
await p.getByLabel('Überschrift', { exact: true }).fill('Mittagsmenü');
await p.getByLabel('Text (Leerzeile = neuer Absatz)').fill('Montag bis Freitag\nSuppe und Hauptspeise 11,90 €\n\nNur solange der Vorrat reicht.');
await p.getByText('Knopf (optional)').click();
await p.getByLabel('Beschriftung', { exact: true }).fill('Jetzt anrufen');
await p.getByLabel('Ziel: Telefonnummer, Webseite oder E-Mail').fill('+43 1 234 56 78');
await p.getByText('Foto (optional)').click(); await p.getByLabel('Foto auswählen').setInputFiles('img/b.jpg');
const d = new Date(); d.setDate(d.getDate() + 7); await p.getByLabel(/Anzeigen bis/).fill(d.toISOString().slice(0, 10));
await p.getByRole('button', { name: 'Speichern' }).click(); await p.waitForURL(/seite\?gespeichert=1/);
html = await site();
ok(html.includes('id="abschnitt-1"') && html.includes('Mittagsmenü') && html.includes('href="tel:+4312345678"'), 'Eigener Abschnitt mit Knopf auf der Website');
await p.screenshot({ path: 'seite.png' });
// abgelaufen -> weg
await p.goto(B + '/verwaltung/seite/1');
await p.getByLabel(/Anzeigen bis/).fill('2020-01-01');
await p.getByRole('button', { name: 'Speichern' }).click(); await p.waitForURL(/seite\?gespeichert=1/);
ok(!(await site()).includes('id="abschnitt-1"'), 'Abgelaufener Abschnitt verschwindet von selbst');
await p.goto(B + '/verwaltung/seite/1');
await p.getByLabel(/Anzeigen bis/).fill('');
await p.getByRole('button', { name: 'Speichern' }).click(); await p.waitForURL(/seite\?gespeichert=1/);
// Bestellung ausblenden
await post(() => p.getByRole('switch', { name: 'Online-Bestellung' }).click());
html = await site();
ok(!html.includes('id="bestellen"') && !html.includes('class="gv-add"'), 'Bestellung ausgeblendet, keine + Knöpfe');
await post(() => p.getByRole('switch', { name: 'Online-Bestellung' }).click());
// Hintergrundfarbe
await p.goto(B + '/verwaltung/einstellungen');
await p.getByLabel('Eigene Hintergrundfarbe').check();
await p.getByLabel('Hintergrundfarbe wählen').fill('#1f3a2e');
await p.getByLabel('Eigene Farbe für Knöpfe und Akzente').uncheck();
await p.locator('[aria-label="Vorschau"]').scrollIntoViewIfNeeded();
await p.screenshot({ path: 'hintergrund.png' });
await post(() => p.getByRole('button', { name: 'Aussehen speichern' }).click());
html = await site();
ok(html.includes('--gv-bg:#1F3A2E'), 'Eigener Hintergrund auf der Website');
const w = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await w.goto(B + '/'); await w.screenshot({ path: 'site-gruen.png' });
await w.locator('#abschnitt-1').scrollIntoViewIfNeeded(); await w.screenshot({ path: 'site-abschnitt.png' });
ok(errs.length === 0, 'Keine Fehler im Browser ' + errs.join('|'));
await b.close();
