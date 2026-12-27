CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE users (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username      text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role          text NOT NULL CHECK (role IN ('RECEPTION', 'MANAGER'))
);

CREATE TABLE room_types (
  id   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE rooms (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_number  text NOT NULL UNIQUE,
  room_type_id integer NOT NULL REFERENCES room_types(id),
  capacity     integer NOT NULL CHECK (capacity > 0),
  nightly_rate numeric(10,2) NOT NULL CHECK (nightly_rate > 0),
  is_active    boolean NOT NULL DEFAULT true
);

CREATE TABLE guests (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL
);

CREATE TABLE reservations (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reference    text GENERATED ALWAYS AS ('BK-' || (100000 + id)::text) STORED UNIQUE,
  room_id      integer NOT NULL REFERENCES rooms(id),
  guest_id     integer NOT NULL REFERENCES guests(id),
  arrival      date NOT NULL,
  departure    date NOT NULL,
  nightly_rate numeric(10,2) NOT NULL CHECK (nightly_rate > 0),
  nights       integer GENERATED ALWAYS AS (departure - arrival) STORED,
  total        numeric(12,2) GENERATED ALWAYS AS (nightly_rate * (departure - arrival)) STORED,
  status       text NOT NULL DEFAULT 'CONFIRMED'
               CHECK (status IN ('CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED')),
  created_at   timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT valid_dates CHECK (departure > arrival),

  CONSTRAINT no_double_booking EXCLUDE USING gist (
    room_id WITH =,
    daterange(arrival, departure, '[)') WITH &&
  ) WHERE (status <> 'CANCELLED')
);

CREATE INDEX reservations_guest_id_idx ON reservations (guest_id);

CREATE TABLE reservation_events (
  id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reservation_id integer NOT NULL REFERENCES reservations(id),
  from_status    text,
  to_status      text NOT NULL,
  actor_id       integer NOT NULL REFERENCES users(id),
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX reservation_events_reservation_id_idx ON reservation_events (reservation_id);
