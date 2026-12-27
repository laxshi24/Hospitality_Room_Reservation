import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { env } from '../src/env.js';

const TEST_DB = 'hotel_booking_test';

// Runs once before all tests: makes a fresh test database with the seed data.
export default async function setup() {
  const client = new pg.Client({
    host: env('DB_HOST'),
    port: Number(env('DB_PORT')),
    user: env('POSTGRES_USER'),
    password: env('POSTGRES_PASSWORD'),
    database: env('POSTGRES_DB'),
  });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`);
  await client.query(`CREATE DATABASE ${TEST_DB}`);
  await client.end();

  for (const script of ['db/migrate.js', 'db/seed.js']) {
    execFileSync(process.execPath, [script], {
      env: { ...process.env, POSTGRES_DB: TEST_DB },
    });
  }
}
