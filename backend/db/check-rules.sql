\set ON_ERROR_ROLLBACK on
BEGIN;

INSERT INTO room_types (name) VALUES ('Check type');
INSERT INTO rooms (room_number, room_type_id, capacity, nightly_rate)
  SELECT 'CHECK-101', id, 2, 100 FROM room_types WHERE name = 'Check type';
INSERT INTO guests (name, email, phone) VALUES ('Check Guest', 'check@example.com', '000');

CREATE FUNCTION pg_temp.book(a date, d date) RETURNS text LANGUAGE sql AS $$
  INSERT INTO reservations (room_id, guest_id, arrival, departure, nightly_rate)
  SELECT r.id, g.id, a, d, r.nightly_rate
  FROM rooms r, guests g
  WHERE r.room_number = 'CHECK-101' AND g.email = 'check@example.com'
  RETURNING arrival || ' to ' || departure || ', nights ' || nights || ', total ' || total;
$$;

\echo '1. 10-12: should work'
SELECT pg_temp.book('2027-01-10', '2027-01-12');
\echo '2. 11-13: should fail with no_double_booking'
SELECT pg_temp.book('2027-01-11', '2027-01-13');
\echo '3. 12-14: should work'
SELECT pg_temp.book('2027-01-12', '2027-01-14');
\echo '4. 12-12: should fail with valid_dates'
SELECT pg_temp.book('2027-01-12', '2027-01-12');
\echo '5. Cancel 10-12, then book 10-12 again: should work'
UPDATE reservations SET status = 'CANCELLED' WHERE arrival = '2027-01-10';
SELECT pg_temp.book('2027-01-10', '2027-01-12');

ROLLBACK;
