import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { env } from '../env.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';

@Module({
  imports: [
    JwtModule.register({
      secret: env('JWT_SECRET'),
      signOptions: { expiresIn: '8h' },
    }),
  ],
  controllers: [AuthController],
  // APP_GUARD puts the guard on every endpoint in the whole app.
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule {}
