// Legt den Plattform-Admin und ein Beispiel-Restaurant an (nur, was noch fehlt).
import crypto from 'node:crypto';
import pg from 'pg';

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const N = 16384, r = 8, p = 1;
  const key = crypto.scryptSync(pw, salt, 64, { N, r, p, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${N}$${r}$${p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (email) {
    const pw = process.env.ADMIN_PASSWORD || '';
    // ADMIN_PASSWORD_HASH: fertiger scrypt-Hash, damit kein Klartext-Passwort in Dateien stehen muss.
    const hash = process.env.ADMIN_PASSWORD_HASH || (pw ? hashPassword(pw) : null);
    const r = await db.query(
      `INSERT INTO users (email, name, role, password_hash) VALUES ($1, 'Plattform-Admin', 'superadmin', $2)
       ON CONFLICT (email) DO NOTHING RETURNING id`,
      [email, hash],
    );
    if (r.rowCount) console.log('Plattform-Admin angelegt:', email);
  }

  const exists = await db.query(`SELECT 1 FROM restaurants WHERE slug = 'bella-vista'`);
  if (!exists.rowCount) {
    const { rows: [rest] } = await db.query(
      `INSERT INTO restaurants (slug, name, style, settings) VALUES ('bella-vista', 'Pizzeria Bella Vista', 'pizzeria', $1) RETURNING id`,
      [JSON.stringify({
        kind: 'Pizzeria · Holzofen', kind_en: 'Pizzeria · Wood-fired oven',
        tagline: 'Neapolitanische Pizza aus dem Holzofen, hausgemachte Pasta und italienische Weine.',
        tagline_en: 'Neapolitan pizza from the wood-fired oven, homemade pasta and Italian wines.',
        about: 'Seit 1998 backen wir unsere Pizza im Holzofen, mit Teig, der 48 Stunden reift.\n\nFamilie Rossi freut sich auf Ihren Besuch.',
        about_en: 'Since 1998 we have been baking our pizza in a wood-fired oven, with dough that rests for 48 hours.\n\nThe Rossi family looks forward to your visit.',
        street: 'Musterstraße 1', city: '1010 Wien', phone: '+43 1 000 00 00', email: 'info@example.com',
        delivery: true, delivery_fee_cents: 250, min_order_cents: 1500,
        delivery_area: 'Wir liefern im 1. und 7. Bezirk.', delivery_area_en: 'We deliver to districts 1 and 7.',
      })],
    );
    const menu = {
      Pizza: [['Margherita', 'Tomaten, Fior di Latte, Basilikum', 'A, G', 950, 'veg'], ['Diavola', 'Tomaten, Mozzarella, scharfe Salami', 'A, G', 1200, 'spicy'], ['Quattro Formaggi', 'Vier Käsesorten', 'A, G', 1350, 'veg']],
      Pasta: [['Spaghetti Carbonara', 'Guanciale, Ei, Pecorino', 'A, C, G', 1250, ''], ['Penne Arrabbiata', 'Tomaten, Knoblauch, Chili', 'A', 1050, 'vegan spicy']],
      Vorspeisen: [['Bruschetta', 'Tomaten, Basilikum, Olivenöl', 'A', 700, 'vegan'], ['Vitello Tonnato', 'Kalbfleisch, Thunfischsauce', 'C, D', 1200, '']],
      Desserts: [['Tiramisu', 'Hausgemacht', 'A, C, G', 650, 'veg'], ['Panna Cotta', 'Mit Beerensauce', 'G', 550, 'veg']],
    };
    let cpos = 0;
    for (const [cat, dishes] of Object.entries(menu)) {
      const { rows: [c] } = await db.query(
        'INSERT INTO menu_categories (restaurant_id, name, name_en, position) VALUES ($1, $2, $3, $4) RETURNING id',
        [rest.id, cat, { Vorspeisen: 'Starters' }[cat] ?? null, cpos++]);
      let dpos = 0;
      for (const [name, desc, all, price, flags] of dishes) {
        await db.query(
          `INSERT INTO dishes (restaurant_id, category_id, name, description, allergens, price_cents, vegetarian, vegan, spicy, position)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [rest.id, c.id, name, desc, all, price, flags.includes('veg'), flags.includes('vegan'), flags.includes('spicy'), dpos++]);
      }
    }
    const hours = { 1: [['11:30', '14:30'], ['17:30', '22:00']], 2: [['11:30', '14:30'], ['17:30', '22:00']], 3: [['11:30', '14:30'], ['17:30', '22:00']], 4: [['11:30', '14:30'], ['17:30', '22:30']], 5: [['11:30', '22:30']], 6: [['12:00', '21:00']] };
    for (const [day, ranges] of Object.entries(hours)) {
      for (const [o, c] of ranges) {
        await db.query('INSERT INTO opening_hours (restaurant_id, weekday, opens, closes) VALUES ($1,$2,$3,$4)', [rest.id, Number(day), o, c]);
      }
    }
    for (const host of (process.env.SEED_DOMAINS || '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean)) {
      await db.query('INSERT INTO domains (host, restaurant_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [host, rest.id]);
    }
    console.log('Beispiel-Restaurant „Pizzeria Bella Vista“ angelegt.');
  }
  // Test-Zugang als Wirt des Beispiel-Restaurants (auch nachträglich; bestehende Konten bleiben unverändert).
  const owner = (process.env.DEMO_OWNER_EMAIL || '').trim().toLowerCase();
  if (owner) {
    const pw = process.env.DEMO_OWNER_PASSWORD || '';
    const hash = process.env.DEMO_OWNER_PASSWORD_HASH || (pw ? hashPassword(pw) : null);
    const r = await db.query(
      `INSERT INTO users (email, name, role, restaurant_id, password_hash)
       SELECT $1, 'Wirt (Test)', 'owner', id, $2 FROM restaurants WHERE slug = 'bella-vista'
       ON CONFLICT DO NOTHING RETURNING id`, [owner, hash]);
    if (r.rowCount) console.log('Test-Wirt angelegt:', owner);
  }
} finally {
  await db.end();
}
