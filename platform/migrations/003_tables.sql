-- Automatische Tischvergabe: Tische des Restaurants und Zuordnung der Reservierungen.
CREATE TABLE restaurant_tables (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  seats         int NOT NULL CHECK (seats BETWEEN 1 AND 50),
  number        int NOT NULL,
  online        boolean NOT NULL DEFAULT true
);
CREATE INDEX restaurant_tables_idx ON restaurant_tables(restaurant_id, seats);

ALTER TABLE reservations
  ADD COLUMN table_id uuid REFERENCES restaurant_tables(id) ON DELETE SET NULL,
  ADD COLUMN ends_at  timestamptz,
  ADD COLUMN source   text NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'phone'));
CREATE INDEX reservations_table_idx ON reservations(table_id, starts_at);
