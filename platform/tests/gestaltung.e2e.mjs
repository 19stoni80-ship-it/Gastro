import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const B = 'http://localhost:3000'; const b = await chromium.launch();
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const errs = [];
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => errs.push(e.message));
ok((await (await fetch(B + '/')).text()).includes('gv-layout-bild'), 'Standard ist A Bildstark');
await p.goto(B + '/login');
await p.getByLabel('E-Mail').fill('wirt@example.com'); await p.getByLabel('Passwort', { exact: true }).fill('bella-vista-pw');
await p.getByRole('button', { name: 'Anmelden' }).click(); await p.waitForURL(B + '/verwaltung');
await p.goto(B + '/verwaltung/einstellungen#aussehen');
await p.locator('#aussehen').scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
await p.screenshot({ path: 'gestaltung-admin.png' });
const g = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
for (const [label, key] of [['C · Elegant', 'elegant'], ['B · Hell und klar', 'klar'], ['A · Bildstark', 'bild']]) {
  await p.getByLabel(label).check();
  await Promise.all([p.waitForResponse((r) => r.request().method() === 'POST'), p.getByRole('button', { name: 'Aussehen speichern' }).click()]);
  await p.waitForTimeout(800);
  ok((await (await fetch(B + '/')).text()).includes('gv-layout-' + key), 'Gestaltung ' + label + ' gespeichert');
  await g.goto(B + '/'); await g.screenshot({ path: `echt-${key}-top.png` });
  await g.evaluate(() => window.scrollBy(0, document.querySelector('#speisekarte').getBoundingClientRect().top - 70)); await g.waitForTimeout(200);
  await g.screenshot({ path: `echt-${key}-menu.png` });
}
ok(errs.length === 0, 'Keine Fehler im Browser ' + errs.join('|'));
await b.close();
