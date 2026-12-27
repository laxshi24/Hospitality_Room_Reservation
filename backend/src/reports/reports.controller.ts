import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import pg from 'pg';
import { Roles } from '../auth/auth.decorators.js';
import { IsDateOnly } from '../common/validation.js';
import { ReservationsService } from '../reservations/reservations.service.js';

class OccupancyQuery {
  @IsDateOnly()
  date: string;
}

@Roles('MANAGER')
@Controller()
export class ReportsController {
  constructor(
    @Inject(pg.Pool) private readonly pool: pg.Pool,
    private readonly reservations: ReservationsService,
  ) {}

  // A booking counts on a date when arrival <= date < departure.
  //   occupied: the guest checked in (also when they have checked out since)
  //   booked:   confirmed, but the guest has not checked in yet
  // Cancelled bookings never count.
  @Get('occupancy')
  async occupancy(@Query() { date }: OccupancyQuery) {
    const { rows } = await this.pool.query<{
      status: string | null;
      isActive: boolean;
    }>(
      `SELECT r.room_number AS "roomNumber", r.is_active AS "isActive",
              b.status, b.reference, b.arrival, b.departure,
              g.name AS "guestName"
       FROM rooms r
       LEFT JOIN reservations b
         ON b.room_id = r.id
        AND b.status <> 'CANCELLED'
        AND b.arrival <= $1::date
        AND b.departure > $1::date
       LEFT JOIN guests g ON g.id = b.guest_id
       ORDER BY r.room_number`,
      [date],
    );

    const inUse = rows.filter((row) => row.status !== null);
    const booked = inUse.filter((row) => row.status === 'CONFIRMED').length;
    return {
      date,
      occupied: inUse.length - booked,
      booked,
      free: rows.filter((row) => row.isActive && row.status === null).length,
      rooms: inUse,
    };
  }

  @Get('guests/:id/reservations')
  async guestHistory(@Param('id', ParseIntPipe) id: number) {
    const { rows } = await this.pool.query(
      'SELECT id, name, email, phone FROM guests WHERE id = $1',
      [id],
    );
    if (!rows[0]) throw new NotFoundException('Guest not found');
    return {
      guest: rows[0],
      reservations: await this.reservations.list({ guestId: id }),
    };
  }
}
