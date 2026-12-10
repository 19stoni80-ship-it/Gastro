-- Grundschema der Gastro-Plattform

CREATE TABLE restaurants (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{2,60}$'),
  name          text NOT NULL,
  style         text NOT NULL DEFAULT 'pizzeria',
  settings      jsonb NOT NULL DEFAULT '{}'::jsonb,
  closed_on     date,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE domains (
  host          text PRIMARY KEY CHECK (host = lower(host)),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE
);

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  name          text NOT NULL DEFAULT '',
  password_hash text,
  role          text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'superadmin')),
  restaurant_id uuid REFERENCES restaurants(id) ON DELETE CASCADE,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (role = 'superadmin' OR restaurant_id IS NOT NULL)
);

CREATE TABLE sessions (
  token_hash    text PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  acting_restaurant_id uuid REFERENCES restaurants(id) ON DELETE SET NULL,
  expires_at    timestamptz NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE login_tokens (
  token_hash    text PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose       text NOT NULL CHECK (purpose IN ('login', 'reset')),
  expires_at    timestamptz NOT NULL,
  used_at       timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_tokens_user_idx ON login_tokens(user_id);

CREATE TABLE auth_attempts (
  key           text NOT NULL,
  at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_attempts_idx ON auth_attempts(key, at);

CREATE TABLE menu_categories (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name          text NOT NULL,
  name_en       text,
  position      int NOT NULL DEFAULT 0
);
CREATE INDEX menu_categories_restaurant_idx ON menu_categories(restaurant_id, position);

CREATE TABLE dishes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  category_id   uuid NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
  name          text NOT NULL,
  name_en       text,
  description   text NOT NULL DEFAULT '',
  description_en text,
  price_cents   int NOT NULL CHECK (price_cents >= 0),
  allergens     text NOT NULL DEFAULT '',
  vegetarian    boolean NOT NULL DEFAULT false,
  vegan         boolean NOT NULL DEFAULT false,
  spicy         boolean NOT NULL DEFAULT false,
  available     boolean NOT NULL DEFAULT true,
  number        text,
  image_path    text,
  position      int NOT NULL DEFAULT 0
);
CREATE INDEX dishes_restaurant_idx ON dishes(restaurant_id, category_id, position);

-- Öffnungszeiten: mehrere Zeitfenster pro Wochentag (0 = Montag)
CREATE TABLE opening_hours (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  weekday       smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  opens         time NOT NULL,
  closes        time NOT NULL
);
CREATE INDEX opening_hours_restaurant_idx ON opening_hours(restaurant_id, weekday);

CREATE TABLE photos (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  path          text NOT NULL,
  caption       text NOT NULL DEFAULT '',
  position      int NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE reservations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  starts_at     timestamptz NOT NULL,
  guests        int NOT NULL CHECK (guests > 0),
  name          text NOT NULL,
  email         text NOT NULL,
  phone         text NOT NULL,
  note          text NOT NULL DEFAULT '',
  status        text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'declined')),
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reservations_restaurant_idx ON reservations(restaurant_id, starts_at);

CREATE TABLE orders (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  number        int NOT NULL,
  mode          text NOT NULL CHECK (mode IN ('pickup', 'delivery')),
  wanted_at     timestamptz,
  items         jsonb NOT NULL,
  subtotal_cents int NOT NULL,
  fee_cents     int NOT NULL DEFAULT 0,
  total_cents   int NOT NULL,
  customer      jsonb NOT NULL,
  payment       text NOT NULL CHECK (payment IN ('cash', 'card')),
  status        text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'accepted', 'done', 'cancelled')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, number)
);
CREATE INDEX orders_restaurant_idx ON orders(restaurant_id, created_at);
