import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { loginAs, startApp } from './helpers.js';

interface Row {
  roomNumber: string;
  guestName: string;
  arrival: string;
  departure: string;
  status: string;
}

describe('Booking list, occupancy and guest history', () => {
  let app: INestApplication<App>;
  let reception: Awaited<ReturnType<typeof loginAs>>;
  let manager: Awaited<ReturnType<typeof loginAs>>;

  beforeAll(async () => {
    app = await startApp();
    reception = await loginAs(app, 'reception');
    manager = await loginAs(app, 'manager');
  });

  afterAll(async () => {
    await app.close();
  });

  const list = async (query = ''): Promise<Row[]> =>
    (await reception('get', `/reservations?${query}`).expect(200)).body;

  describe('booking list', () => {
    it('shows every booking with room, guest and reference', async () => {
      const rows = await list();
      expect(rows).toHaveLength(16);
      expect(rows[0]).toMatchObject({
        reference: 'BK-100001',
        roomNumber: '101',
        guestName: 'Esther Demo',
      });
    });

    it('filters by status', async () => {
      const rows = await list('status=CANCELLED');
      expect(rows.map((row) => row.roomNumber)).toEqual(['203', '301']);
    });

    it('filters by date and leaves out a guest departing that day', async () => {
      const rows = await list('from=2027-01-10&to=2027-01-10&status=CONFIRMED');
      expect(rows.map((row) => `${row.roomNumber} ${row.arrival}`)).toEqual([
        '203 2027-01-09',
        '101 2027-01-10',
        '102 2027-01-10',
      ]);
    });

    it('rejects a wrong status, a wrong date and reversed dates', async () => {
      for (const query of [
        'status=WRONG',
        'from=2027-02-30',
        'from=2027-01-12&to=2027-01-10',
      ]) {
        await reception('get', `/reservations?${query}`).expect(400);
      }
    });
  });

  describe('occupancy', () => {
    // Counted by hand from db/seed.js.
    it.each([
      ['2026-12-02', 1, 0, 7], // 101, a stay that has finished
      ['2027-01-10', 2, 3, 3], // in: 201, 202. booked: 101, 102, 203
      ['2027-01-11', 1, 4, 3], // in: 201. booked: 101, 102, 103, 202
      ['2027-01-16', 0, 0, 8], // 101 leaves on this day
    ])(
      'matches the manual count on %s',
      async (date, occupied, booked, free) => {
        const res = await manager('get', `/occupancy?date=${date}`).expect(200);
        expect(res.body).toMatchObject({ date, occupied, booked, free });
      },
    );

    it('lists the rooms in use on 10 January', async () => {
      const res = await manager('get', '/occupancy?date=2027-01-10');
      expect(
        res.body.rooms.map((r: Row) => `${r.roomNumber} ${r.status}`),
      ).toEqual([
        '101 CONFIRMED',
        '102 CONFIRMED',
        '201 CHECKED_IN',
        '202 CHECKED_IN',
        '203 CONFIRMED',
      ]);
    });

    it('rejects a wrong date and blocks reception', async () => {
      await manager('get', '/occupancy').expect(400);
      await manager('get', '/occupancy?date=10-01-2027').expect(400);
      await reception('get', '/occupancy?date=2027-01-10').expect(403);
    });
  });

  describe('guest history', () => {
    it('shows all bookings of one guest', async () => {
      const guests = await manager('get', '/guests');
      const asha = guests.body.find(
        (g: { name: string }) => g.name === 'Asha Demo',
      );
      const res = await manager('get', `/guests/${asha.id}/reservations`);
      expect(res.body.guest.name).toBe('Asha Demo');
      expect(
        res.body.reservations.map((r: Row) => `${r.roomNumber} ${r.status}`),
      ).toEqual(['201 CHECKED_OUT', '201 CHECKED_IN', '101 CONFIRMED']);
    });

    it('answers 404 for an unknown guest and blocks reception', async () => {
      await manager('get', '/guests/999/reservations').expect(404);
      await reception('get', '/guests/1/reservations').expect(403);
    });
  });
});
