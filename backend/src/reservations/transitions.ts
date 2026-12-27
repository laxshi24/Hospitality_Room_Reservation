import type { Role } from '../auth/auth.decorators.js';

export const STATUSES = [
  'CONFIRMED',
  'CHECKED_IN',
  'CHECKED_OUT',
  'CANCELLED',
] as const;
export type Status = (typeof STATUSES)[number];
export type NextStatus = Exclude<Status, 'CONFIRMED'>;

// The state diagram as a table. Anything not listed here is not allowed.
export const TRANSITIONS: Record<NextStatus, { from: Status; role: Role }> = {
  CHECKED_IN: { from: 'CONFIRMED', role: 'RECEPTION' },
  CHECKED_OUT: { from: 'CHECKED_IN', role: 'RECEPTION' },
  CANCELLED: { from: 'CONFIRMED', role: 'MANAGER' },
};
