import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

export async function startApp(): Promise<INestApplication<App>> {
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

  return (method: 'get' | 'post' | 'put', path: string, body?: object) =>
    request(app.getHttpServer())
      [method](path)
      .set('Authorization', `Bearer ${res.body.token}`)
      .send(body);
}
