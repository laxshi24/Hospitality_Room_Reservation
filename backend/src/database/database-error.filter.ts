import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  HttpException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import pg from 'pg';

const messages: Record<string, string> = {
  room_types_name_key: 'This room type already exists',
  rooms_room_number_key: 'This room number already exists',
  rooms_room_type_id_fkey: 'This room type does not exist',
  reservations_guest_id_fkey: 'This guest does not exist',
};

// Turns database rule errors into clear API errors.
@Catch(pg.DatabaseError)
export class DatabaseErrorFilter extends BaseExceptionFilter {
  catch(error: pg.DatabaseError, host: ArgumentsHost) {
    super.catch(this.toHttpError(error) ?? error, host);
  }

  private toHttpError(error: pg.DatabaseError): HttpException | undefined {
    const message = messages[error.constraint ?? ''];
    switch (error.code) {
      case '23505': // unique rule
        return new ConflictException(message ?? 'This already exists');
      case '23P01': // no_double_booking rule
        return new ConflictException(
          'This room is already booked for these dates',
        );
      case '23503': // points to a row that does not exist
        return new BadRequestException(message ?? 'Linked record not found');
      case '22003': // number too big for the column
      case '22008': // date the database cannot store
        return new BadRequestException('Number or date is out of range');
      default:
        return undefined; // unknown problem, so the API answers 500
    }
  }
}
