import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { loginAs, startApp } from './helpers.js';

describe('Rooms and guests', () => {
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

  const freeRooms = async (query: string) => {
    const res = await reception('get', `/rooms/availability?${query}`);
    expect(res.status).toBe(200);
    return res.body.map((room: { roomNumber: string }) => room.roomNumber);
  };

  describe('availability', () => {
    it('hides booked and inactive rooms, and shows cancelled dates as free', async () => {
      // 301 has only a cancelled booking on these dates. 303 is inactive.
      expect(
        await freeRooms('arrival=2027-01-10&departure=2027-01-12'),
      ).toEqual(['301', '302']);
    });

    it('shows room 101 as free from the day the last guest leaves', async () => {
      expect(
        await freeRooms('arrival=2027-01-12&departure=2027-01-14'),
      ).toEqual(['101', '203', '301', '302']);
    });

    it('returns nights, rate and total', async () => {
      const res = await reception(
        'get',
        '/rooms/availability?arrival=2027-01-12&departure=2027-01-14',
      );
      expect(res.body[0]).toMatchObject({
        roomNumber: '101',
        nights: 2,
        nightlyRate: '100.00',
        total: '200.00',
      });
    });

    it('filters by room type', async () => {
      const types = await reception('get', '/room-types');
      const single = types.body.find(
        (t: { name: string }) => t.name === 'Single',
      );
      expect(
        await freeRooms(
          `arrival=2027-01-12&departure=2027-01-14&roomTypeId=${single.id}`,
        ),
      ).toEqual(['101']);
    });

    it.each([
      ['zero nights', 'arrival=2027-01-12&departure=2027-01-12'],
      ['reversed dates', 'arrival=2027-01-14&departure=2027-01-12'],
      ['a date that does not exist', 'arrival=2027-02-28&departure=2027-02-30'],
      ['a missing date', 'arrival=2027-01-12'],
    ])('rejects %s', async (_name, query) => {
      await reception('get', `/rooms/availability?${query}`).expect(400);
    });
  });

  describe('room setup', () => {
    const newRoom = {
      roomNumber: '901',
      roomTypeId: 1,
      capacity: 2,
      nightlyRate: 120.5,
      isActive: false,
    };

    it('blocks reception from adding a room', async () => {
      await reception('post', '/rooms', newRoom).expect(403);
    });

    it('lets the manager add and change a room', async () => {
      const added = await manager('post', '/rooms', newRoom).expect(201);
      expect(added.body).toMatchObject({ nightlyRate: '120.50' });

      const changed = await manager('put', `/rooms/${added.body.id}`, {
        ...newRoom,
        nightlyRate: 130,
      }).expect(200);
      expect(changed.body).toMatchObject({ nightlyRate: '130.00' });
    });

    it('rejects a room number that already exists', async () => {
      const res = await manager('post', '/rooms', {
        ...newRoom,
        roomNumber: '101',
      }).expect(409);
      expect(res.body.message).toBe('This room number already exists');
    });

    it('rejects a wrong room type, a zero rate and an unknown room', async () => {
      const wrongType = { ...newRoom, roomNumber: '902', roomTypeId: 999 };
      await manager('post', '/rooms', wrongType).expect(400);
      await manager('post', '/rooms', { ...newRoom, nightlyRate: 0 }).expect(
        400,
      );
      await manager('put', '/rooms/99999', {
        ...newRoom,
        roomNumber: '903',
      }).expect(404);
    });
  });

  describe('guests', () => {
    const guest = {
      name: 'Test Guest',
      email: 'test@example.com',
      phone: '555-0199',
    };

    it('lets reception add and change a guest', async () => {
      const added = await reception('post', '/guests', guest).expect(201);
      const changed = await reception('put', `/guests/${added.body.id}`, {
        ...guest,
        name: 'New Name',
      }).expect(200);
      expect(changed.body.name).toBe('New Name');
    });

    it('rejects an empty name and a bad email', async () => {
      await reception('post', '/guests', { ...guest, name: '  ' }).expect(400);
      await reception('post', '/guests', { ...guest, email: 'x' }).expect(400);
    });

    it('lets the manager read guests but not add them', async () => {
      await manager('get', '/guests').expect(200);
      await manager('post', '/guests', guest).expect(403);
    });
  });
});
