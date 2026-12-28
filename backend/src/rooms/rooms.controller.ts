import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import pg from 'pg';
import { Roles } from '../auth/auth.decorators.js';
import {
  checkStayDates,
  IsDateOnly,
  IsRoomNumber,
  Trim,
} from '../common/validation.js';
import { deleteRow } from '../database/delete-row.js';

const sleeps = { message: 'Sleeps must be a whole number from 1 to 20' };
const rate = {
  message: 'Nightly rate must be from 0.01 to 1000000, with at most 2 decimals',
};

class RoomDto {
  @Trim()
  @IsRoomNumber()
  roomNumber: string;

  @IsInt({ message: 'Choose a room type' })
  roomTypeId: number;

  @IsInt(sleeps)
  @Min(1, sleeps)
  @Max(20, sleeps)
  capacity: number;

  @IsNumber({ maxDecimalPlaces: 2 }, rate)
  @Min(0.01, rate)
  @Max(1_000_000, rate)
  nightlyRate: number;

  @IsBoolean()
  isActive: boolean;
}

class AvailabilityQuery {
  @IsDateOnly()
  arrival: string;

  @IsDateOnly()
  departure: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  roomTypeId?: number;
}

const ROOM_COLUMNS = `
  r.id, r.room_number AS "roomNumber", r.room_type_id AS "roomTypeId",
  t.name AS "roomType", r.capacity, r.nightly_rate AS "nightlyRate",
  r.is_active AS "isActive"`;

@Controller('rooms')
export class RoomsController {
  constructor(@Inject(pg.Pool) private readonly pool: pg.Pool) {}

  @Get()
  async list() {
    const { rows } = await this.pool.query(
      `SELECT ${ROOM_COLUMNS}
       FROM rooms r JOIN room_types t ON t.id = r.room_type_id
       ORDER BY r.room_number`,
    );
    return rows;
  }

  @Get('availability')
  async availability(@Query() query: AvailabilityQuery) {
    checkStayDates(query.arrival, query.departure);

    const { rows } = await this.pool.query(
      `SELECT ${ROOM_COLUMNS},
              $2::date - $1::date AS nights,
              r.nightly_rate * ($2::date - $1::date) AS total
       FROM rooms r JOIN room_types t ON t.id = r.room_type_id
       WHERE r.is_active
         AND ($3::int IS NULL OR r.room_type_id = $3)
         AND NOT EXISTS (
           SELECT 1 FROM reservations b
           WHERE b.room_id = r.id
             AND b.status <> 'CANCELLED'
             AND b.arrival < $2::date
             AND b.departure > $1::date
         )
       ORDER BY r.room_number`,
      [query.arrival, query.departure, query.roomTypeId ?? null],
    );
    return rows;
  }

  @Roles('MANAGER')
  @Post()
  async create(@Body() body: RoomDto) {
    const { rows } = await this.pool.query(
      `INSERT INTO rooms (room_number, room_type_id, capacity, nightly_rate, is_active)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      this.values(body),
    );
    return this.findOne(rows[0].id);
  }

  @Roles('MANAGER')
  @Put(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: RoomDto) {
    await this.pool.query(
      `UPDATE rooms SET room_number = $1, room_type_id = $2, capacity = $3,
                        nightly_rate = $4, is_active = $5
       WHERE id = $6`,
      [...this.values(body), id],
    );
    return this.findOne(id);
  }

  @Roles('MANAGER')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return deleteRow(this.pool, 'rooms', id, {
      notFound: 'Room not found',
      inUse:
        'This room has bookings, so it cannot be deleted. Make it inactive instead.',
    });
  }

  private values(body: RoomDto) {
    return [
      body.roomNumber,
      body.roomTypeId,
      body.capacity,
      body.nightlyRate,
      body.isActive,
    ];
  }

  private async findOne(id: number) {
    const { rows } = await this.pool.query(
      `SELECT ${ROOM_COLUMNS}
       FROM rooms r JOIN room_types t ON t.id = r.room_type_id
       WHERE r.id = $1`,
      [id],
    );
    if (!rows[0]) throw new NotFoundException('Room not found');
    return rows[0];
  }
}
