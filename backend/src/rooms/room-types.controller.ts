import {
  Body,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import pg from 'pg';
import { Roles } from '../auth/auth.decorators.js';
import { Trim } from '../common/validation.js';

class RoomTypeDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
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
}
