# Gastro-Plattform

Eigene Web-App für Restaurant-Websites (Next.js + PostgreSQL), mehrere Restaurants über Domains.

Lokal:
    cp .env.example .env   # Werte anpassen
    npm install && npm run migrate && npm run seed && npm run dev

Server (Docker):
    DB_PASSWORD=... docker compose up -d --build
    docker compose exec app node scripts/seed.mjs

Ohne SMTP_HOST landen E-Mails als Textdateien in ./mail-outbox.
