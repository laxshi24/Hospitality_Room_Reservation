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
} from '@nestjs/common';
import pg from 'pg';
import { Roles } from '../auth/auth.decorators.js';
import { IsRoomTypeName, Trim } from '../common/validation.js';
import { deleteRow } from '../database/delete-row.js';

class RoomTypeDto {
  @Trim()
  @IsRoomTypeName()
  name: string;
}

@Controller('room-types')
export class RoomTypesController {
  constructor(@Inject(pg.Pool) private readonly pool: pg.Pool) {}

  @Get()
  async list() {
    const { rows } = await this.pool.query(
      'SELECT id, name FROM room_types ORDER BY name',
    );
    return rows;
  }

  @Roles('MANAGER')
  @Post()
  async create(@Body() body: RoomTypeDto) {
    const { rows } = await this.pool.query(
      'INSERT INTO room_types (name) VALUES ($1) RETURNING id, name',
      [body.name],
    );
    return rows[0];
  }

  @Roles('MANAGER')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: RoomTypeDto,
  ) {
    const { rows } = await this.pool.query(
      'UPDATE room_types SET name = $2 WHERE id = $1 RETURNING id, name',
      [id, body.name],
    );
    if (!rows[0]) throw new NotFoundException('Room type not found');
    return rows[0];
  }

  @Roles('MANAGER')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return deleteRow(this.pool, 'room_types', id, {
      notFound: 'Room type not found',
      inUse: 'Some rooms use this type, so it cannot be deleted.',
    });
  }
}
