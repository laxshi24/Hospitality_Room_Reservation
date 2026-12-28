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

    it('rejects a wrong number, room type or rate and an unknown room', async () => {
      for (const roomNumber of ['', '10 1', '1@1', '10A', 'abc', '123456']) {
        await manager('post', '/rooms', { ...newRoom, roomNumber }).expect(400);
      }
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

  describe('deleting rooms and room types', () => {
    it('deletes a room and a type that nothing uses', async () => {
      const type = await manager('post', '/room-types', { name: 'Family' });
      const room = await manager('post', '/rooms', {
        roomNumber: '950',
        roomTypeId: type.body.id,
        capacity: 4,
        nightlyRate: 200,
        isActive: true,
      }).expect(201);

      // The type is in use until its room is gone.
      const typeUrl = `/room-types/${type.body.id}`;
      await manager('delete', typeUrl).expect(409);
      await reception('delete', `/rooms/${room.body.id}`).expect(403);
      await manager('delete', `/rooms/${room.body.id}`).expect(200);
      await reception('delete', typeUrl).expect(403);
      await manager('delete', typeUrl).expect(200);

      await manager('delete', `/rooms/${room.body.id}`).expect(404);
      await manager('delete', typeUrl).expect(404);
    });

    it('keeps a room that has bookings', async () => {
      const before = await manager('get', '/rooms');
      const room = before.body.find(
        (r: { roomNumber: string }) => r.roomNumber === '101',
      );
      const res = await manager('delete', `/rooms/${room.id}`).expect(409);
      expect(res.body.message).toContain('This room has bookings');
      const after = await manager('get', '/rooms');
      expect(after.body).toEqual(before.body);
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

    it('checks the guest name, email and phone', async () => {
      for (const wrong of [
        { name: '  ' },
        { name: 'Asha123' },
        { email: 'x' },
        { phone: 'abc' },
        { phone: '12345' },
        { phone: '1234567890123456' },
      ]) {
        const res = await reception('post', '/guests', { ...guest, ...wrong });
        expect(res.status, JSON.stringify(wrong)).toBe(400);
        expect(res.body.message).toHaveLength(1);
      }

      // Names and phone numbers from different countries are fine.
      for (const good of [
        { name: "Anne-Marie O'Neil" },
        { name: 'மெய்ரு' },
        { phone: '+94 77 123 4567' },
        { phone: '(011) 234-5678' },
      ]) {
        await reception('post', '/guests', { ...guest, ...good }).expect(201);
      }
    });

    it('lets the manager read guests but not add them', async () => {
      await manager('get', '/guests').expect(200);
      await manager('post', '/guests', guest).expect(403);
    });
  });
});
