import { randomBytes, scryptSync } from 'node:crypto';
import pg from 'pg';

// Fictional demo data. Running this file deletes all existing data first.

const users = [
  { username: 'reception', password: 'reception123', role: 'RECEPTION' },
  { username: 'manager', password: 'manager123', role: 'MANAGER' },
];

const roomTypes = ['Single', 'Double', 'Suite'];

// [room number, type, capacity, nightly rate, active]
const rooms = [
  ['101', 'Single', 1, 100, true],
  ['102', 'Single', 1, 100, true],
  ['103', 'Single', 1, 110, true],
  ['201', 'Double', 2, 150, true],
  ['202', 'Double', 2, 150, true],
  ['203', 'Double', 2, 160, true],
  ['301', 'Suite', 4, 300, true],
  ['302', 'Suite', 4, 320, true],
  ['303', 'Suite', 4, 320, false],
];

const guests = [
  ['Asha Demo', 'asha@example.com', '555-0101'],
  ['Bala Demo', 'bala@example.com', '555-0102'],
  ['Chitra Demo', 'chitra@example.com', '555-0103'],
  ['Dinesh Demo', 'dinesh@example.com', '555-0104'],
  ['Esther Demo', 'esther@example.com', '555-0105'],
  ['Farook Demo', 'farook@example.com', '555-0106'],
];

// [room, guest email name, arrival, departure, nightly rate, status]
const reservations = [
  // Past stays. Room 101 was cheaper then, so its old price stays 80.
  ['101', 'esther', '2026-12-01', '2026-12-04', 80, 'CHECKED_OUT'],
  ['102', 'farook', '2026-12-05', '2026-12-07', 100, 'CHECKED_OUT'],
  ['201', 'asha', '2026-12-10', '2026-12-12', 150, 'CHECKED_OUT'],
  ['103', 'chitra', '2026-12-20', '2026-12-23', 110, 'CHECKED_OUT'],

  // Guests in the hotel now.
  ['202', 'farook', '2026-12-25', '2027-01-11', 150, 'CHECKED_IN'],
  ['201', 'asha', '2026-12-26', '2027-01-15', 150, 'CHECKED_IN'],

  // Stay that crosses the year end.
  ['301', 'bala', '2026-12-30', '2027-01-02', 300, 'CONFIRMED'],

  // Room 101 from the brief. 12-14 January is left free for the demo.
  ['101', 'asha', '2027-01-10', '2027-01-12', 100, 'CONFIRMED'],
  ['101', 'bala', '2027-01-14', '2027-01-16', 100, 'CONFIRMED'],

  // Back-to-back stays: one guest leaves on the day the next one arrives.
  ['102', 'chitra', '2027-01-08', '2027-01-10', 100, 'CONFIRMED'],
  ['102', 'dinesh', '2027-01-10', '2027-01-13', 100, 'CONFIRMED'],
  ['202', 'dinesh', '2027-01-11', '2027-01-13', 150, 'CONFIRMED'],

  ['103', 'esther', '2027-01-11', '2027-01-14', 110, 'CONFIRMED'],

  // A cancelled booking, then a new booking on the freed dates.
  ['203', 'bala', '2027-01-09', '2027-01-12', 160, 'CANCELLED'],
  ['203', 'chitra', '2027-01-09', '2027-01-11', 160, 'CONFIRMED'],

  ['301', 'dinesh', '2027-01-10', '2027-01-11', 300, 'CANCELLED'],
];

const BOOKED_AT = '2026-11-25T10:00:00Z';
const CANCELLED_AT = '2026-11-28T10:00:00Z';

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

// The status changes each booking went through: [from, to, who, when]
function eventsFor(arrival, departure, status) {
  const events = [[null, 'CONFIRMED', 'reception', BOOKED_AT]];
  if (status === 'CANCELLED') {
    events.push(['CONFIRMED', 'CANCELLED', 'manager', CANCELLED_AT]);
  }
  if (status === 'CHECKED_IN' || status === 'CHECKED_OUT') {
    events.push(['CONFIRMED', 'CHECKED_IN', 'reception', `${arrival}T09:00:00Z`]);
  }
  if (status === 'CHECKED_OUT') {
    events.push(['CHECKED_IN', 'CHECKED_OUT', 'reception', `${departure}T05:00:00Z`]);
  }
  return events;
}

const client = new pg.Client({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
});

await client.connect();
try {
  await client.query('BEGIN');
  await client.query(
    `TRUNCATE users, room_types, rooms, guests, reservations, reservation_events
     RESTART IDENTITY`,
  );

  for (const { username, password, role } of users) {
    await client.query(
      'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)',
      [username, hashPassword(password), role],
    );
  }

  for (const name of roomTypes) {
    await client.query('INSERT INTO room_types (name) VALUES ($1)', [name]);
  }

  for (const [number, type, capacity, rate, active] of rooms) {
    await client.query(
      `INSERT INTO rooms (room_number, room_type_id, capacity, nightly_rate, is_active)
       VALUES ($1, (SELECT id FROM room_types WHERE name = $2), $3, $4, $5)`,
      [number, type, capacity, rate, active],
    );
  }

  for (const guest of guests) {
    await client.query('INSERT INTO guests (name, email, phone) VALUES ($1, $2, $3)', guest);
  }

  for (const [room, guest, arrival, departure, rate, status] of reservations) {
    const { rows } = await client.query(
      `INSERT INTO reservations
         (room_id, guest_id, arrival, departure, nightly_rate, status, created_at)
       VALUES (
         (SELECT id FROM rooms WHERE room_number = $1),
         (SELECT id FROM guests WHERE email = $2),
         $3, $4, $5, $6, $7)
       RETURNING id`,
      [room, `${guest}@example.com`, arrival, departure, rate, status, BOOKED_AT],
    );

    for (const [from, to, actor, at] of eventsFor(arrival, departure, status)) {
      await client.query(
        `INSERT INTO reservation_events
           (reservation_id, from_status, to_status, actor_id, created_at)
         VALUES ($1, $2, $3, (SELECT id FROM users WHERE username = $4), $5)`,
        [rows[0].id, from, to, actor, at],
      );
    }
  }

  await client.query('COMMIT');
  console.log(`Seeded ${rooms.length} rooms and ${reservations.length} bookings`);
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  await client.end();
}
