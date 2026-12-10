# Gastro-Funktionen (Plugin) – Version 0.1.0

Tischreservierung und Online-Bestellung (Abholung/Lieferung) für das Theme „Gastro-Vorlage“.

## Installieren
1. Plugins → Installieren → Plugin hochladen → `gastro-funktionen.zip` → Aktivieren.
2. Die Formulare erscheinen automatisch auf der Startseite (Bereiche „Tisch reservieren“ und „Online bestellen“).
3. Einstellungen → Gastro-Funktionen: E-Mail für Benachrichtigungen, Liefergebiet, Mindestbestellwert, Liefergebühr usw.

## Im Alltag
- **Reservierungen** (linkes Menü): neue Anfragen sind markiert. „Bestätigen“ oder „Ablehnen“ schickt dem Gast automatisch eine E-Mail.
- **Bestellungen** (linkes Menü): „Annehmen“, „Als erledigt markieren“ oder „Stornieren“. Annehmen und Stornieren informieren den Kunden per E-Mail.
- Uhrzeiten richten sich nach den Öffnungszeiten im Customizer. Bestellt werden kann nur für heute, während geöffnet ist.
- Reservierungen und Bestellungen werden nach 90 Tagen automatisch gelöscht.

## Wichtig für den Livebetrieb
- **E-Mail-Versand:** Viele Hoster stellen Mails von WordPress unzuverlässig zu. Ein SMTP-Plugin (z. B. „WP Mail SMTP“) mit dem E-Mail-Konto des Restaurants einrichten.
- **Datenschutzerklärung:** Einstellungen → Datenschutz → Seite veröffentlichen. Unter „Leitfaden“ steht ein fertiger Textvorschlag für Reservierung, Bestellung und Karte.
- **Cookie-Banner:** Nicht nötig, solange keine Statistik-, Werbe- oder Social-Media-Plugins dazukommen. Theme und Plugin setzen für Besucher keine Cookies und laden ohne Klick nichts von fremden Servern.
- **Bezahlung:** bar oder Karte bei Abholung/Lieferung. Online-Zahlung ist (noch) nicht eingebaut.
- **Seiten-Cache:** Falls ein Cache-Plugin genutzt wird, die Startseite vom Cache ausnehmen, damit die Formulare gültig bleiben.

## Shortcodes für andere Themes
`[gastro_reservierung]` und `[gastro_bestellung]`
