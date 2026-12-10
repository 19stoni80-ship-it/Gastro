# Gastro-Vorlage

WordPress-Vorlage für Restaurants aller Art (Pizzeria, Asia, Taverne, Gasthaus, Modern).

- `theme/gastro-vorlage/` – das Theme (Design, Speisekarte, Customizer, Beispielinhalte)
- `plugin/gastro-funktionen/` – Reservierung und Online-Bestellung

## Testseite

Jeder Push auf `main` lädt Theme und Plugin automatisch per FTPS auf die Testseite
(`.github/workflows/deploy-test.yml`). Von Hand starten: **Actions → Testseite deployen → Run workflow**.

### Einmalig einrichten

1. Beim Hoster eine Subdomain anlegen (z. B. `test.tonisteiner.com`) und dort WordPress installieren.
   Die bestehende Hauptseite bleibt davon unberührt.
2. Im Repository unter **Settings → Secrets and variables → Actions → New repository secret** anlegen:

   | Name | Inhalt | Beispiel |
   |---|---|---|
   | `FTP_SERVER` | FTP-Server des Hosters | `ftp.tonisteiner.com` |
   | `FTP_USERNAME` | FTP-Benutzer | |
   | `FTP_PASSWORD` | FTP-Passwort | |
   | `WP_CONTENT_DIR` | Pfad zum `wp-content`-Ordner der Testseite, aus Sicht des FTP-Zugangs, ohne `/` am Ende | `test.tonisteiner.com/wp-content` |

   Am sichersten ist ein eigener FTP-Benutzer, der nur den Ordner der Testseite sieht.
3. **Actions → Testseite deployen → Run workflow** starten.
4. Im WP-Admin der Testseite: Design → Themes → **Gastro-Vorlage** aktivieren,
   Plugins → **Gastro-Funktionen** aktivieren,
   Design → Gastro-Vorlage → Variante wählen → **Beispielinhalte anlegen**,
   Einstellungen → Permalinks einmal speichern.

Der Workflow schreibt nur in `wp-content/themes/gastro-vorlage/` und `wp-content/plugins/gastro-funktionen/`.

Details zu Theme und Plugin: siehe die README-Dateien in den beiden Ordnern.
