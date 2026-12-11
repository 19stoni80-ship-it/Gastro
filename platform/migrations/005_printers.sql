-- Cloud-Bondrucker (Star CloudPRNT, Epson Server Direct Print): Drucker fragen selbst nach Aufträgen.
CREATE TABLE printers (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants ON DELETE CASCADE,
  name          text NOT NULL,
  kind          text NOT NULL CHECK (kind IN ('star', 'epson')),
  token         text NOT NULL UNIQUE,            -- geheimer Teil der Adresse, die im Drucker eingetragen wird
  paper         int  NOT NULL DEFAULT 80 CHECK (paper IN (58, 80)),
  print_on      text NOT NULL DEFAULT 'new' CHECK (print_on IN ('new', 'accepted')),
  copies        int  NOT NULL DEFAULT 1 CHECK (copies BETWEEN 1 AND 3),
  last_seen     timestamptz,
  last_status   text,
  mac           text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE print_jobs (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  printer_id    uuid NOT NULL REFERENCES printers ON DELETE CASCADE,
  order_id      uuid REFERENCES orders ON DELETE CASCADE,
  kind          text NOT NULL DEFAULT 'order' CHECK (kind IN ('order', 'test')),
  status        text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'done', 'failed')),
  attempts      int  NOT NULL DEFAULT 0,
  error         text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  sent_at       timestamptz,
  done_at       timestamptz
);
CREATE INDEX print_jobs_queue ON print_jobs (printer_id, status, created_at);
