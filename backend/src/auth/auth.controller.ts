import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IsNotEmpty, IsString } from 'class-validator';
import pg from 'pg';
import { CurrentUser, Public } from './auth.decorators.js';
import type { AuthUser } from './auth.decorators.js';
import { passwordMatches } from './password.js';

class LoginDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(pg.Pool) private readonly pool: pg.Pool,
    private readonly jwt: JwtService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginDto) {
    const { rows } = await this.pool.query<
      AuthUser & { password_hash: string }
    >(
      'SELECT id, username, role, password_hash FROM users WHERE username = $1',
      [body.username],
    );
    const found = rows[0];

    // Same message for both cases, so nobody can find out which usernames exist.
    if (!found || !passwordMatches(body.password, found.password_hash)) {
      throw new UnauthorizedException('Wrong username or password');
    }

    const user: AuthUser = {
      id: found.id,
      username: found.username,
      role: found.role,
    };
    return { token: await this.jwt.signAsync(user), user };
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
