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
