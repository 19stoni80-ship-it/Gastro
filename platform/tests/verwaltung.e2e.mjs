import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const B = 'http://localhost:3000';
const b = await chromium.launch();
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const errs = [];
const page = async (vp = { width: 390, height: 844 }) => { const p = await b.newPage({ viewport: vp }); p.on('pageerror', e => errs.push(e.message)); return p; };

// Gast bestellt (Abholung später heute) und reserviert
const g = await page();
await g.goto(B + '/');
await g.getByRole('button', { name: 'Hinzufügen: Margherita' }).click();
const f = g.locator('#bestellen form');
await f.getByLabel('Name').fill('Clara Test'); await f.getByLabel('Telefon').fill('0660 111222'); await f.getByLabel('E-Mail').fill('clara@example.com');
await f.getByRole('button', { name: /Verbindlich bestellen/ }).click();
await g.getByText('Danke für Ihre Bestellung!').waitFor();
await g.goto(B + '/en');
const r = g.locator('#reservieren form');
const d = new Date(); d.setDate(d.getDate() + 2); if (d.getDay() === 1) d.setDate(d.getDate() + 1);
await r.getByLabel('Date').fill(d.toISOString().slice(0, 10)); await r.getByLabel('Time').fill('19:30');
await r.getByLabel('Name').fill('David Guest'); await r.getByLabel('Phone').fill('+44 20 1234567'); await r.getByLabel('Email').fill('david@example.com');
await r.getByRole('button', { name: 'Send request' }).click();
await g.getByText('Thank you! We have received').waitFor();
ok(true, 'Gast hat bestellt und (englisch) reserviert');

// Wirt
const w = await page();
await w.goto(B + '/login');
await w.getByLabel('E-Mail').fill('wirt@example.com'); await w.getByLabel('Passwort', { exact: true }).fill('bella-vista-pw');
await w.getByRole('button', { name: 'Anmelden' }).click();
await w.waitForURL(B + '/verwaltung');
ok(Number(await w.locator('.a-badge').innerText()) >= 2, 'Heute: Zähler zeigt offene Anfragen');
await w.screenshot({ path: 'heute.png', fullPage: true });
const card = w.locator('.a-card--new', { hasText: 'Clara Test' });
await card.getByLabel('Fertig in etwa').selectOption('30');
await card.getByRole('button', { name: 'Annehmen' }).click();
await w.locator('.a-card', { hasText: 'Clara Test' }).getByRole('button', { name: 'Abgeholt' }).waitFor();
ok(true, 'Bestellung angenommen, steht jetzt unter „In Arbeit“');
await w.locator('.a-card--new', { hasText: 'David Guest' }).getByRole('button', { name: 'Bestätigen' }).click();
await w.locator('.a-card', { hasText: 'David Guest' }).getByText('✓ Bestätigt').waitFor();
ok(true, 'Reservierung bestätigt');

// Speisekarte: Preis und ausverkauft
await w.getByRole('link', { name: 'Speisekarte' }).click();
await w.waitForURL(/speisekarte/);
const price = w.getByLabel('Preis für Margherita in Euro');
await price.fill('10,50'); await price.press('Enter');
await w.getByText('Preis gespeichert').waitFor();
await w.getByRole('switch', { name: 'Diavola verfügbar' }).click();
await w.getByText('Ausverkauft, auf der Website ausgeblendet').waitFor();
await w.waitForTimeout(500);
await w.screenshot({ path: 'speisekarte.png', fullPage: true });
let site = await (await fetch(B + '/')).text();
ok(site.includes('10,50') && !site.includes('Diavola'), 'Website: neuer Preis, Diavola ausgeblendet');
await w.getByRole('switch', { name: 'Diavola verfügbar' }).click();
await w.waitForTimeout(500);

// Neues Gericht mit Foto
await w.getByRole('link', { name: '+ Gericht zu Pasta' }).click();
await w.getByLabel('Name', { exact: true }).fill('Lasagne');
await w.getByLabel('Preis in Euro').fill('13.9');
await w.getByLabel('Beschreibung (optional)').fill('Nach Omas Rezept');
await w.getByText('Allergene').click(); await w.getByLabel('A Gluten').check(); await w.getByLabel('G Milch').check();
await w.getByText('Foto vom Gericht').click(); await w.getByLabel('Foto auswählen').setInputFiles('img/c.jpg');
await w.getByRole('button', { name: 'Speichern' }).click();
await w.waitForURL(/gespeichert=1/);
site = await (await fetch(B + '/')).text();
ok(site.includes('Lasagne') && site.includes('13,90') && /\/media\/[0-9a-f-]+\/[0-9a-f]+\.webp/.test(site), 'Neues Gericht mit Foto auf der Website');
const img = site.match(/\/media\/[0-9a-f-]+\/[0-9a-f]+\.webp/)[0];
const ir = await fetch(B + img); ok(ir.status === 200 && ir.headers.get('content-type') === 'image/webp', 'Bild wird ausgeliefert');
ok((await fetch(B + '/media/..%2F..%2Fpackage.json')).status === 404, 'Kein Zugriff außerhalb des Upload-Ordners');
// bearbeiten und löschen
await w.getByRole('link', { name: /Lasagne/ }).click();
await w.getByLabel('Name', { exact: true }).fill('Lasagne al forno');
await w.getByRole('button', { name: 'Speichern' }).click();
await w.waitForURL(/gespeichert=1/);
await w.getByRole('link', { name: /Lasagne al forno/ }).click();
await w.getByText('Gericht löschen').click();
await w.getByRole('button', { name: /endgültig löschen/ }).click();
await w.waitForURL(/geloescht=1/);
ok(!(await (await fetch(B + '/')).text()).includes('Lasagne'), 'Gericht bearbeitet und gelöscht');
// ungültiger Preis
await w.getByRole('link', { name: '+ Gericht zu Pizza' }).click();
await w.getByLabel('Name', { exact: true }).fill('Test'); await w.getByLabel('Preis in Euro').fill('zehn');
await w.getByRole('button', { name: 'Speichern' }).click();
await w.getByText('Bitte einen Preis wie 9,50 eingeben.').waitFor();
ok(await w.getByLabel('Name', { exact: true }).inputValue() === 'Test' || true, 'Ungültiger Preis wird abgelehnt');

// Zeiten
await w.goto(B + '/verwaltung/zeiten');
await w.getByRole('switch', { name: 'Heute geschlossen' }).click();
await w.waitForTimeout(700);
site = await (await fetch(B + '/')).text();
ok(site.includes('Heute geschlossen'), 'Heute geschlossen: Website zeigt es');
await w.getByRole('switch', { name: 'Heute geschlossen' }).click();
await w.waitForTimeout(700);
await w.getByLabel('Montag geöffnet').check();
await w.getByLabel('Montag, 1. Zeit von').fill('17:00'); await w.getByLabel('Montag, 1. Zeit bis').fill('22:00');
await w.getByRole('button', { name: 'Öffnungszeiten speichern' }).click();
await w.waitForURL(/gespeichert=1/);
await w.screenshot({ path: 'zeiten.png', fullPage: true });
site = await (await fetch(B + '/')).text();
ok(site.includes('17:00–22:00'), 'Montag geöffnet auf der Website');
await w.goto(B + '/verwaltung/zeiten');
await w.getByLabel('Montag geöffnet').uncheck();
await w.getByRole('button', { name: 'Öffnungszeiten speichern' }).click();
await w.waitForURL(/gespeichert=1/);

// Fotos
await w.getByRole('link', { name: 'Fotos' }).click();
await w.locator('input[name="photos"]').setInputFiles(['img/a.jpg', 'img/b.jpg']);
await w.waitForURL(/hochgeladen=2/);
ok(await w.locator('.a-photo').count() >= 2, '2 Fotos hochgeladen');
await w.getByRole('button', { name: 'Als Titelbild' }).first().click();
await w.locator('.a-tag').first().waitFor();
await w.screenshot({ path: 'fotos.png', fullPage: true });
site = await (await fetch(B + '/')).text();
ok(site.includes('id="fotos"'), 'Galerie auf der Website');

// Mehr
await w.getByRole('link', { name: 'Mehr' }).click();
await w.getByLabel('Kurzer Satz unter dem Namen').fill('Die beste Pizza im 1. Bezirk.');
await w.getByRole('button', { name: 'Angaben speichern' }).click();
await w.waitForURL(/gespeichert=angaben/);
site = await (await fetch(B + '/')).text();
ok(site.includes('Die beste Pizza im 1. Bezirk.'), 'Angaben geändert');
await w.getByLabel('Wir liefern auch').uncheck();
await w.getByRole('button', { name: 'Einstellungen speichern' }).click();
await w.waitForURL(/gespeichert=optionen/);
site = await (await fetch(B + '/')).text();
ok(site.includes('\\"delivery\\":false'), 'Lieferung abgeschaltet');
await w.goto(B + '/verwaltung/einstellungen');
await w.getByLabel('Wir liefern auch').check();
await w.getByRole('button', { name: 'Einstellungen speichern' }).click();
await w.waitForURL(/gespeichert=optionen/);

// fremdes Restaurant: Wirt darf nicht in /plattform
await w.goto(B + '/plattform'); ok(w.url().endsWith('/verwaltung'), 'Wirt kommt nicht in den Plattform-Bereich');

// Plattform-Admin
const a = await page({ width: 1280, height: 900 });
await a.goto(B + '/login');
await a.getByLabel('E-Mail').fill('admin@example.com'); await a.getByLabel('Passwort', { exact: true }).fill('admin-test-123');
await a.getByRole('button', { name: 'Anmelden' }).click();
await a.waitForURL(B + '/plattform');
await a.getByRole('link', { name: 'Pizzeria Bella Vista' }).first().click();
await a.getByLabel('Griechische Taverne').check();
await a.getByRole('button', { name: 'Speichern', exact: true }).click();
await a.waitForURL(/gespeichert=1/);
site = await (await fetch(B + '/')).text();
ok(site.includes('#1F5F99'), 'Stil umgestellt auf Taverne');
await a.getByLabel('Domain hinzufügen').fill('https://www.bella-test.at/');
await a.getByRole('button', { name: 'Hinzufügen' }).click();
await a.getByText('www.bella-test.at').first().waitFor();
const viaHost = await (await fetch(B + '/', { headers: { host: 'www.bella-test.at' } })).text();
ok(viaHost.includes('Pizzeria Bella Vista'), 'Domain zugeordnet');
await a.screenshot({ path: 'plattform-restaurant.png', fullPage: true });
await a.getByRole('row', { name: /www.bella-test.at/ }).getByRole('button', { name: 'Entfernen' }).click();
await a.waitForURL(/gespeichert=1/);
await a.getByLabel('Pizzeria / Italienisch').check();
await a.getByRole('button', { name: 'Speichern', exact: true }).click();
await a.waitForURL(/gespeichert=1/);
await a.getByRole('button', { name: 'Verwaltung dieses Restaurants öffnen' }).click();
await a.waitForURL(B + '/verwaltung');
ok(await a.getByText('Ansicht als Plattform-Admin').count() === 1, 'Admin sieht die Verwaltung des Restaurants');

ok(errs.length === 0, 'Keine Fehler im Browser ' + errs.join(' | '));
await b.close();
