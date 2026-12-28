import { applyDecorators, BadRequestException } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsISO8601, Matches } from 'class-validator';

// Removes spaces at both ends, so "   " counts as empty.
export const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

// Accepts only a real calendar date such as 2027-01-10. Rejects 2027-02-30.
export const IsDateOnly = () =>
  applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '$property must be YYYY-MM-DD' }),
    IsISO8601({ strict: true }, { message: '$property is not a real date' }),
  );

// YYYY-MM-DD text sorts in date order, so comparing the text is safe.
export function checkStayDates(arrival: string, departure: string) {
  if (departure <= arrival) {
    throw new BadRequestException('Departure must be after arrival');
  }
}

// Letters of any language, with spaces, dots, apostrophes and hyphens.
export const IsPersonName = () =>
  Matches(/^(?=.{2,100}$)[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u, {
    message: 'Name must be 2 to 100 letters, without numbers or symbols',
  });

// 7 to 15 digits. May start with + and contain spaces, hyphens and brackets.
export const IsPhone = () =>
  Matches(/^\+?(?=(?:\D*\d){7,15}\D*$)[\d ()-]+$/, {
    message: 'Phone must have 7 to 15 digits, such as +94 77 123 4567',
  });

export const IsRoomNumber = () =>
  Matches(/^[0-9]{1,5}$/, {
    message: 'Room number must be 1 to 5 digits, without letters',
  });

export const IsRoomTypeName = () =>
  Matches(/^(?=.{2,50}$)[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} '&-]*$/u, {
    message: 'Room type must be 2 to 50 letters or numbers',
  });
