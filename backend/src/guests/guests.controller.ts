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
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import pg from 'pg';
import { Roles } from '../auth/auth.decorators.js';
import { Trim } from '../common/validation.js';

class GuestDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @Trim()
  @IsEmail()
  email: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone: string;
}

@Controller('guests')
export class GuestsController {
  constructor(@Inject(pg.Pool) private readonly pool: pg.Pool) {}

  @Get()
  async list() {
    const { rows } = await this.pool.query(
      'SELECT id, name, email, phone FROM guests ORDER BY name, id',
    );
    return rows;
  }

  @Roles('RECEPTION')
  @Post()
  async create(@Body() body: GuestDto) {
    const { rows } = await this.pool.query(
      `INSERT INTO guests (name, email, phone) VALUES ($1, $2, $3)
       RETURNING id, name, email, phone`,
      [body.name, body.email, body.phone],
    );
    return rows[0];
  }

  @Roles('RECEPTION')
  @Put(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: GuestDto) {
    const { rows } = await this.pool.query(
      `UPDATE guests SET name = $2, email = $3, phone = $4 WHERE id = $1
       RETURNING id, name, email, phone`,
      [id, body.name, body.email, body.phone],
    );
    if (!rows[0]) throw new NotFoundException('Guest not found');
    return rows[0];
  }
}
