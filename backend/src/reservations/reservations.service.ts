import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import pg from 'pg';
import type { AuthUser } from '../auth/auth.decorators.js';
import { inTransaction } from '../database/transaction.js';
import { NextStatus, Status, TRANSITIONS } from './transitions.js';

export interface NewReservation {
  roomId: number;
  guestId: number;
  arrival: string;
  departure: string;
}

export interface ReservationFilter {
  from?: string;
  to?: string;
  status?: Status;
  guestId?: number;
}

const SELECT_RESERVATION = `
  SELECT b.id, b.reference, b.status, b.arrival, b.departure, b.nights,
         b.nightly_rate AS "nightlyRate", b.total,
         r.id AS "roomId", r.room_number AS "roomNumber",
         g.id AS "guestId", g.name AS "guestName"
  FROM reservations b
  JOIN rooms r ON r.id = b.room_id
  JOIN guests g ON g.id = b.guest_id`;

@Injectable()
export class ReservationsService {
  constructor(@Inject(pg.Pool) private readonly pool: pg.Pool) {}

  async create(input: NewReservation, actor: AuthUser) {
    const id = await inTransaction(this.pool, async (client) => {
      // Lock the room row. A second booking for this room waits here.
      const rooms = await client.query(
        'SELECT nightly_rate, is_active FROM rooms WHERE id = $1 FOR UPDATE',
        [input.roomId],
      );
      const room = rooms.rows[0];
      if (!room) throw new NotFoundException('Room not found');
      if (!room.is_active) throw new ConflictException('Room is not active');

      // If the dates overlap, the no_double_booking rule rejects this INSERT.
      const created = await client.query(
        `INSERT INTO reservations (room_id, guest_id, arrival, departure, nightly_rate)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [
          input.roomId,
          input.guestId,
          input.arrival,
          input.departure,
          room.nightly_rate, // price copy, taken from the database
        ],
      );
      const newId: number = created.rows[0].id;
      await this.addEvent(client, newId, null, 'CONFIRMED', actor);
      return newId;
    });
    return this.findOne(id);
  }

  async transition(id: number, to: NextStatus, actor: AuthUser) {
    const rule = TRANSITIONS[to];
    if (actor.role !== rule.role) {
      throw new ForbiddenException(`Only ${rule.role} can do this`);
    }

    await inTransaction(this.pool, async (client) => {
      // Lock the booking, so two changes cannot happen at the same time.
      const { rows } = await client.query<{ status: Status }>(
        'SELECT status FROM reservations WHERE id = $1 FOR UPDATE',
        [id],
      );
      if (!rows[0]) throw new NotFoundException('Reservation not found');

      const from = rows[0].status;
      if (from !== rule.from) {
        throw new ConflictException(
          `Cannot change a ${from} booking to ${to}. It must be ${rule.from}.`,
        );
      }

      await client.query('UPDATE reservations SET status = $2 WHERE id = $1', [
        id,
        to,
      ]);
      await this.addEvent(client, id, from, to, actor);
    });
    return this.findOne(id);
  }

  // Bookings with at least one night from `from` to `to`, both days included.
  // A filter that is not given is null, and then it does not limit the list.
  async list(filter: ReservationFilter) {
    const { rows } = await this.pool.query(
      `${SELECT_RESERVATION}
       WHERE ($1::date IS NULL OR b.departure > $1)
         AND ($2::date IS NULL OR b.arrival <= $2)
         AND ($3::text IS NULL OR b.status = $3)
         AND ($4::int IS NULL OR b.guest_id = $4)
       ORDER BY b.arrival, r.room_number, b.id`,
      [
        filter.from ?? null,
        filter.to ?? null,
        filter.status ?? null,
        filter.guestId ?? null,
      ],
    );
    return rows;
  }

  async findOne(id: number) {
    const { rows } = await this.pool.query(
      `${SELECT_RESERVATION} WHERE b.id = $1`,
      [id],
    );
    if (!rows[0]) throw new NotFoundException('Reservation not found');

    const events = await this.pool.query(
      `SELECT e.from_status AS "from", e.to_status AS "to",
              u.username AS actor, e.created_at AS at
       FROM reservation_events e JOIN users u ON u.id = e.actor_id
       WHERE e.reservation_id = $1
       ORDER BY e.id`,
      [id],
    );
    return { ...rows[0], events: events.rows };
  }

  private async addEvent(
    client: pg.PoolClient,
    reservationId: number,
    from: Status | null,
    to: Status,
    actor: AuthUser,
  ) {
    await client.query(
      `INSERT INTO reservation_events (reservation_id, from_status, to_status, actor_id)
       VALUES ($1, $2, $3, $4)`,
      [reservationId, from, to, actor.id],
    );
  }
}
