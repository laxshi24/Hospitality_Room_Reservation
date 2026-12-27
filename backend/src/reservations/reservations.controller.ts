import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { IsIn, IsInt, IsOptional } from 'class-validator';
import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthUser } from '../auth/auth.decorators.js';
import { checkStayDates, IsDateOnly } from '../common/validation.js';
import { ReservationsService } from './reservations.service.js';
import { STATUSES, TRANSITIONS } from './transitions.js';
import type { NextStatus, Status } from './transitions.js';

class CreateReservationDto {
  @IsInt()
  roomId: number;

  @IsInt()
  guestId: number;

  @IsDateOnly()
  arrival: string;

  @IsDateOnly()
  departure: string;
}

class TransitionDto {
  @IsIn(Object.keys(TRANSITIONS))
  status: NextStatus;
}

class ListQuery {
  @IsOptional()
  @IsDateOnly()
  from?: string;

  @IsOptional()
  @IsDateOnly()
  to?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Roles('RECEPTION')
  @Post()
  create(@Body() body: CreateReservationDto, @CurrentUser() user: AuthUser) {
    checkStayDates(body.arrival, body.departure);
    return this.reservations.create(body, user);
  }

  // The allowed role depends on the new status, so the service checks it.
  @Post(':id/transition')
  @HttpCode(200)
  transition(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: TransitionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reservations.transition(id, body.status, user);
  }

  @Get()
  list(@Query() query: ListQuery) {
    if (query.from && query.to && query.to < query.from) {
      throw new BadRequestException('To date must not be before from date');
    }
    return this.reservations.list(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.reservations.findOne(id);
  }
}
