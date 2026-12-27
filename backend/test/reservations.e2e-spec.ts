import { INestApplication } from '@nestjs/common';
import pg from 'pg';
import { App } from 'supertest/types.js';
import { loginAs, startApp } from './helpers.js';

describe('Reservations', () => {
  let app: INestApplication<App>;
  let pool: pg.Pool;
  let reception: Awaited<ReturnType<typeof loginAs>>;
  let secondReception: Awaited<ReturnType<typeof loginAs>>;
  let manager: Awaited<ReturnType<typeof loginAs>>;
  const roomIds: Record<string, number> = {};

  // Fresh data before every test, so tests do not affect each other.
  beforeEach(async () => {
    app = await startApp();
    pool = app.get(pg.Pool);
    reception = await loginAs(app, 'reception');
    secondReception = await loginAs(app, 'reception');
    manager = await loginAs(app, 'manager');
    const { rows } = await pool.query('SELECT id, room_number FROM rooms');
    for (const row of rows) roomIds[row.room_number] = row.id;
  });

  afterEach(async () => {
    await app.close();
  });

  const booking = (room: string, arrival: string, departure: string) => ({
    roomId: roomIds[room],
    guestId: 1,
    arrival,
    departure,
  });

  // Everything saved about bookings, to compare before and after.
  const savedState = async () => {
    const bookings = await pool.query('SELECT * FROM reservations ORDER BY id');
    const events = await pool.query(
      'SELECT * FROM reservation_events ORDER BY id',
    );
    return { bookings: bookings.rows, events: events.rows };
  };

  const idOf = async (room: string, arrival: string) => {
    const { rows } = await pool.query(
      `SELECT id FROM reservations
       WHERE room_id = $1 AND arrival = $2 AND status <> 'CANCELLED'`,
      [roomIds[room], arrival],
    );
    return rows[0].id as number;
  };

  describe('booking', () => {
    it('allows 12-14 in room 101 after the 10-12 stay', async () => {
      const res = await reception(
        'post',
        '/reservations',
        booking('101', '2027-01-12', '2027-01-14'),
      ).expect(201);
      expect(res.body).toMatchObject({
        reference: expect.stringMatching(/^BK-\d+$/),
        status: 'CONFIRMED',
        arrival: '2027-01-12',
        departure: '2027-01-14',
        nights: 2,
        nightlyRate: '100.00',
        total: '200.00',
        events: [{ from: null, to: 'CONFIRMED', actor: 'reception' }],
      });
    });

    it('rejects 11-13 in room 101 and saves nothing', async () => {
      const before = await savedState();
      const res = await reception(
        'post',
        '/reservations',
        booking('101', '2027-01-11', '2027-01-13'),
      ).expect(409);
      expect(res.body.message).toBe(
        'This room is already booked for these dates',
      );
      expect(await savedState()).toEqual(before);
    });

    it('rejects bad input and saves nothing', async () => {
      const before = await savedState();
      const good = booking('101', '2027-01-12', '2027-01-14');
      const send = (body: object) => reception('post', '/reservations', body);

      await send({ ...good, departure: '2027-01-12' }).expect(400);
      await send({ ...good, departure: '2027-01-11' }).expect(400);
      await send({ ...good, nightlyRate: 1 }).expect(400);
      await send({ ...good, guestId: 999 }).expect(400);
      await send({ ...good, roomId: 999 }).expect(404);
      await send({ ...good, roomId: roomIds['303'] }).expect(409);
      await manager('post', '/reservations', good).expect(403);

      expect(await savedState()).toEqual(before);
    });

    it('lets only one of two simultaneous bookings succeed', async () => {
      // Five rounds on different dates, so the result does not depend on luck.
      for (const day of [10, 12, 14, 16, 18]) {
        const before = await savedState();
        const body = booking('302', `2027-03-${day}`, `2027-03-${day + 2}`);

        const results = await Promise.all([
          reception('post', '/reservations', body),
          secondReception('post', '/reservations', body),
        ]);

        expect(results.map((r) => r.status)).toEqual(
          expect.arrayContaining([201, 409]),
        );
        const after = await savedState();
        expect(after.bookings.length).toBe(before.bookings.length + 1);
        expect(after.events.length).toBe(before.events.length + 1);
      }
    });

    it('keeps the old price when the room rate changes', async () => {
      const id = await idOf('101', '2027-01-10');
      await manager('put', `/rooms/${roomIds['101']}`, {
        roomNumber: '101',
        roomTypeId: 1,
        capacity: 1,
        nightlyRate: 500,
        isActive: true,
      }).expect(200);
      const res = await reception('get', `/reservations/${id}`).expect(200);
      expect(res.body).toMatchObject({
        nightlyRate: '100.00',
        total: '200.00',
      });
    });
  });

  describe('status changes', () => {
    it('goes from confirmed to checked in to checked out', async () => {
      const id = await idOf('101', '2027-01-10');
      const url = `/reservations/${id}/transition`;
      await reception('post', url, { status: 'CHECKED_IN' }).expect(200);
      const res = await reception('post', url, {
        status: 'CHECKED_OUT',
      }).expect(200);

      expect(res.body.status).toBe('CHECKED_OUT');
      expect(res.body.events).toMatchObject([
        { from: null, to: 'CONFIRMED', actor: 'reception' },
        { from: 'CONFIRMED', to: 'CHECKED_IN', actor: 'reception' },
        { from: 'CHECKED_IN', to: 'CHECKED_OUT', actor: 'reception' },
      ]);
    });

    it('frees the dates when the manager cancels', async () => {
      const id = await idOf('101', '2027-01-10');
      const again = booking('101', '2027-01-10', '2027-01-12');
      await reception('post', '/reservations', again).expect(409);

      const res = await manager('post', `/reservations/${id}/transition`, {
        status: 'CANCELLED',
      }).expect(200);
      expect(res.body.events.at(-1)).toMatchObject({
        from: 'CONFIRMED',
        to: 'CANCELLED',
        actor: 'manager',
      });

      await reception('post', '/reservations', again).expect(201);
    });

    it.each([
      ['CHECKED_IN', 'CANCELLED'],
      ['CHECKED_OUT', 'CANCELLED'],
      ['CANCELLED', 'CANCELLED'],
      ['CONFIRMED', 'CHECKED_OUT'],
      ['CHECKED_OUT', 'CHECKED_OUT'],
      ['CANCELLED', 'CHECKED_OUT'],
      ['CHECKED_IN', 'CHECKED_IN'],
      ['CHECKED_OUT', 'CHECKED_IN'],
      ['CANCELLED', 'CHECKED_IN'],
    ])('rejects %s to %s and changes nothing', async (from, to) => {
      const { rows } = await pool.query(
        'SELECT id FROM reservations WHERE status = $1 LIMIT 1',
        [from],
      );
      const before = await savedState();
      const user = to === 'CANCELLED' ? manager : reception;
      const res = await user('post', `/reservations/${rows[0].id}/transition`, {
        status: to,
      }).expect(409);
      expect(res.body.message).toContain(`Cannot change a ${from} booking`);
      expect(await savedState()).toEqual(before);
    });

    it('blocks the wrong role and changes nothing', async () => {
      const url = `/reservations/${await idOf('101', '2027-01-10')}/transition`;
      const before = await savedState();
      await reception('post', url, { status: 'CANCELLED' }).expect(403);
      await manager('post', url, { status: 'CHECKED_IN' }).expect(403);
      await reception('post', url, { status: 'CONFIRMED' }).expect(400);
      expect(await savedState()).toEqual(before);
    });

    it('lets only one win when check-in and cancel happen together', async () => {
      const id = await idOf('101', '2027-01-10');
      const url = `/reservations/${id}/transition`;
      const results = await Promise.all([
        reception('post', url, { status: 'CHECKED_IN' }),
        manager('post', url, { status: 'CANCELLED' }),
      ]);
      expect(results.map((r) => r.status)).toEqual(
        expect.arrayContaining([200, 409]),
      );
      const res = await reception('get', `/reservations/${id}`);
      expect(res.body.events).toHaveLength(2);
    });
  });
});
