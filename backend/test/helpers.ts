import { execFileSync } from 'node:child_process';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Starts the API with fresh seed data in the test database.
export async function startApp(): Promise<INestApplication<App>> {
  execFileSync(process.execPath, ['db/seed.js'], {
    env: { ...process.env, POSTGRES_DB: 'hotel_booking_test' },
  });

  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app: INestApplication<App> = module.createNestApplication();
  await app.init();
  return app;
}

// Logs in and returns a function that calls the API as that user.
export async function loginAs(
  app: INestApplication<App>,
  username: 'reception' | 'manager',
) {
  const res = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ username, password: `${username}123` })
    .expect(200);

  return (
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    body?: object,
  ) =>
    request(app.getHttpServer())
      [method](path)
      .set('Authorization', `Bearer ${res.body.token}`)
      .send(body);
}
