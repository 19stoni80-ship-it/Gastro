#!/usr/bin/env bash
# Läuft AM SERVER. Wird ausschließlich über den Deploy-Schlüssel von GitHub Actions aufgerufen
# (in ~/.ssh/authorized_keys als erzwungener Befehl hinterlegt – der Schlüssel kann nichts anderes).
# Erwartet auf stdin ein tar.gz mit: theme/, plugin/, php/, compose.yml
set -euo pipefail
APP=/opt/apps/gastro
DOMAIN=gastro.tonisteiner.com
VARIANTE=pizzeria
cd "$APP"

TMP="$(mktemp -d "$APP/.incoming.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT
tar -xzf - -C "$TMP"

for f in compose.yml php/uploads.ini theme/gastro-vorlage/style.css plugin/gastro-funktionen/gastro-funktionen.php; do
  [ -f "$TMP/$f" ] || { echo "Fehlt im Paket: $f" >&2; exit 1; }
done

# Passwörter nur beim allerersten Mal erzeugen
if [ ! -f .env ]; then
  ( umask 077; printf 'DB_PASSWORD=%s\nDB_ROOT_PASSWORD=%s\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" > .env )
  echo ".env mit neuen Datenbank-Passwörtern angelegt."
fi

# Inhalte in die bestehenden Ordner kopieren (Ordner bleiben, damit die Bind-Mounts gültig bleiben)
sync_dir() {
  mkdir -p "$APP/$1"
  find "$APP/$1" -mindepth 1 -delete
  cp -a "$TMP/$1/." "$APP/$1/"
}
sync_dir theme/gastro-vorlage
sync_dir plugin/gastro-funktionen
sync_dir php
cp "$TMP/compose.yml" "$APP/compose.yml"

docker compose pull -q gastro-db gastro-wp
docker compose up -d --remove-orphans

# Warten, bis WordPress seine Dateien angelegt hat
for i in $(seq 1 60); do
  docker compose exec -T gastro-wp test -f /var/www/html/wp-config.php && break
  sleep 2
done

WP() { docker compose run --rm -T wpcli wp "$@"; }

if ! WP core is-installed >/dev/null 2>&1; then
  echo "Erste Einrichtung von WordPress ..."
  PW="$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 20)"
  WP core install --url="https://$DOMAIN" --title="Gastro-Vorlage Test" \
     --admin_user=thomas --admin_password="$PW" --admin_email="admin@$DOMAIN" --skip-email
  ( umask 077; printf '%s\n' "$PW" > "$APP/admin-erstpasswort.txt" )
  WP language core install de_DE --activate || echo "Hinweis: Sprachpaket konnte nicht geladen werden."
  WP option update blog_public 0          # Testseite: Suchmaschinen fernhalten
  WP rewrite structure '/%postname%/' --hard
  WP theme activate gastro-vorlage
  WP plugin activate gastro-funktionen
  WP eval "gv_demo_create('$VARIANTE');"
  WP rewrite flush --hard
  echo "WordPress eingerichtet. Admin: thomas, Erst-Passwort in $APP/admin-erstpasswort.txt"
fi

docker compose ps
echo "Deploy fertig: $(date -Is)"
