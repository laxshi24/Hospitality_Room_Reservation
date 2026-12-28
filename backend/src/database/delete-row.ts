import { ConflictException, NotFoundException } from '@nestjs/common';
import pg from 'pg';

// Deletes one row. The database refuses if other rows still point to it,
// for example a room that has bookings. Then nothing is deleted.
export async function deleteRow(
  pool: pg.Pool,
  table: 'rooms' | 'room_types',
  id: number,
  messages: { notFound: string; inUse: string },
) {
  try {
    const result = await pool.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    if (result.rowCount === 0) throw new NotFoundException(messages.notFound);
  } catch (error) {
    if (error instanceof pg.DatabaseError && error.code === '23503') {
      throw new ConflictException(messages.inUse);
    }
    throw error;
  }
  return { id };
}
