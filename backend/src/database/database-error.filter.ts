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
      case '23503': // points to a row that does not exist
        return new BadRequestException(message ?? 'Linked record not found');
      case '22003': // number too big for the column
        return new BadRequestException('Number is out of range');
      default:
        return undefined; // unknown problem, so the API answers 500
    }
  }
}
