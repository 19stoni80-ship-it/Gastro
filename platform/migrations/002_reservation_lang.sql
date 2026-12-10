-- Sprache des Gastes, damit Bestätigungen in seiner Sprache rausgehen.
ALTER TABLE reservations ADD COLUMN lang text NOT NULL DEFAULT 'de' CHECK (lang IN ('de', 'en'));
