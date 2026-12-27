import { scryptSync, timingSafeEqual } from 'node:crypto';

// Stored format is "salt:hash", the same as db/seed.js writes.
export function passwordMatches(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return timingSafeEqual(actual, expected);
}
