import { Controller, Get, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Roles } from '../src/auth/auth.decorators.js';

// Exists only in this test, to check the role rule.
@Controller('test-manager-only')
class ManagerOnlyController {
  @Roles('MANAGER')
  @Get()
  get() {
    return { ok: true };
  }
}

describe('Login and roles', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ManagerOnlyController],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const login = (username: string, password: string) =>
    request(app.getHttpServer())
      .post('/auth/login')
      .send({ username, password });

  const get = (path: string, token?: string) => {
    const req = request(app.getHttpServer()).get(path);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };

  it('logs in and returns the user without the password hash', async () => {
    const res = await login('reception', 'reception123').expect(200);
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      username: 'reception',
      role: 'RECEPTION',
    });
    const me = await get('/auth/me', res.body.token).expect(200);
    expect(me.body).toEqual(res.body.user);
  });

  it('gives the same error for a wrong password and an unknown user', async () => {
    const wrong = await login('reception', 'wrong').expect(401);
    const unknown = await login('nobody', 'wrong').expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('rejects a login without a password', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'reception' })
      .expect(400);
  });

  it('rejects a request with no token or a fake token', async () => {
    await get('/auth/me').expect(401);
    await get('/auth/me', 'fake.token.here').expect(401);
  });

  it('lets a manager in and blocks reception on a manager-only endpoint', async () => {
    const manager = await login('manager', 'manager123');
    const reception = await login('reception', 'reception123');
    await get('/test-manager-only', manager.body.token).expect(200);
    await get('/test-manager-only', reception.body.token).expect(403);
  });
});
