> **Stand Dezember 2026:** gastro.tonisteiner.com läuft mit der eigenen Gastro-Plattform (Ordner `platform/`).
> Ein Push auf `main`, der `platform/` oder `compose.yml` ändert, baut und startet sie am Server neu.
> E-Mail-Versand: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` in `/opt/apps/gastro/.env` eintragen.
> Die WordPress-Dateien unten bleiben nur für das Empfangsskript am Server im Repo; die alten WordPress-Daten liegen weiter in den Docker-Volumes.

# Gastro-Vorlage

WordPress-Vorlage für Restaurants aller Art (Pizzeria, Asia, Taverne, Gasthaus, Modern).

| Pfad | Inhalt |
|---|---|
| `theme/gastro-vorlage/` | Theme (Design, Speisekarte, Customizer, Beispielinhalte) |
| `plugin/gastro-funktionen/` | Plugin für Reservierung und Online-Bestellung |
| `compose.yml` | WordPress + MariaDB als Docker-Container am Server |
| `php/uploads.ini` | PHP-Einstellungen (Upload-Größe) |
| `.github/workflows/deploy.yml` | Automatischer Deploy bei jedem Push auf `main` |
| `deploy/server-deploy.sh` | Empfangsskript am Server (`/opt/apps/gastro/`) |
| `deploy/caddy-add.sh` | Trägt `gastro.tonisteiner.com` einmalig in die Caddy-Konfiguration ein |
| `setup-autodeploy.ps1` | Einmalige Einrichtung des Deploy-Schlüssels (Windows) |

## Testseite

Live: **https://gastro.tonisteiner.com** (für Suchmaschinen gesperrt)

Vorschau der neuen, einfachen Verwaltung für Wirte (Handy, nur zum Ausprobieren):
**https://gastro.tonisteiner.com/wp-content/themes/gastro-vorlage/vorschau/verwaltung.html**

So läuft ein Deploy:
1. Push auf `main`, der `theme/`, `plugin/`, `php/` oder `compose.yml` ändert.
2. GitHub Actions packt diese Ordner und schickt sie per SSH an den Server (194.164.203.140).
3. Der Deploy-Schlüssel darf am Server **nur** `server-deploy.sh` ausführen. Das Skript ersetzt Theme und Plugin
   in `/opt/apps/gastro/` und startet `docker compose up -d`.
4. Beim allerersten Deploy richtet das Skript WordPress selbst ein: deutsche Sprache, Theme und Plugin aktiv,
   Beispielinhalte „Pizzeria“, Permalinks. Admin-Benutzer `thomas`, Erst-Passwort am Server:
   `ssh tonisteiner "cat /opt/apps/gastro/admin-erstpasswort.txt"` (nach dem ersten Login ändern).

Manuell auslösen: **Actions → Deploy Testseite auf tonisteiner.com → Run workflow**.

Die Seite „Die Erben 1980“ und andere Container am Server werden nicht angefasst.

## Einmalige Einrichtung

1. DNS: `gastro.tonisteiner.com` muss auf 194.164.203.140 zeigen (A-Eintrag beim Domain-Anbieter),
   falls es keinen Wildcard-Eintrag gibt.
2. Repository klonen und `setup-autodeploy.ps1` ausführen (PowerShell im Repo-Ordner):
   `powershell -ExecutionPolicy Bypass -File .\setup-autodeploy.ps1`
   Voraussetzung: `ssh tonisteiner` funktioniert (wie bei „Die Erben 1980“).
3. Die beiden Werte, die das Skript in die Zwischenablage legt, im Repository unter
   **Settings → Secrets and variables → Actions → New repository secret** speichern:
   - `DEPLOY_KEY` – privater Deploy-Schlüssel
   - `KNOWN_HOSTS` – Fingerabdruck des Servers

Secrets lassen sich nicht aus einem anderen Repository übernehmen; deshalb bekommt dieses Repository
einen eigenen, ebenso eingeschränkten Schlüssel.

## Geheimnisse

Keine Schlüssel oder Passwörter ins Repository. Datenbank-Passwörter erzeugt der Server beim ersten Deploy
in `/opt/apps/gastro/.env`. Der Deploy-Schlüssel liegt nur auf dem Rechner (`%USERPROFILE%\.ssh\gastro-deploy`)
und als GitHub-Secret.

## Sperren des Deploy-Zugangs

Am Server in `~/.ssh/authorized_keys` die Zeile mit `gastro-deploy` löschen.

## Theme und Plugin von Hand installieren

Für andere Server: Ordner `theme/gastro-vorlage` und `plugin/gastro-funktionen` jeweils als ZIP packen und im
WP-Admin unter Design → Themes bzw. Plugins hochladen. Details in den README-Dateien der beiden Ordner.
