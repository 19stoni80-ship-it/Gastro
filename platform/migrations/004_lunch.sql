-- Tagesmenü: pro Tag Vorspeise/Suppe, 1–3 Hauptspeisen, Dessert und ein Menüpreis.
CREATE TABLE daily_menus (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants ON DELETE CASCADE,
  day           date NOT NULL,
  starter       text NOT NULL DEFAULT '',
  dessert       text NOT NULL DEFAULT '',
  price_cents   int  NOT NULL CHECK (price_cents >= 0),
  UNIQUE (restaurant_id, day)
);

-- Jede Hauptspeise hat eine eigene ID, damit Gäste das Menü mit ihrer Wahl bestellen können.
CREATE TABLE daily_menu_mains (
  id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id  uuid NOT NULL REFERENCES daily_menus ON DELETE CASCADE,
  position int  NOT NULL,
  name     text NOT NULL
);
CREATE INDEX daily_menu_mains_menu ON daily_menu_mains (menu_id, position);
