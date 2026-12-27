import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';

export type Role = 'RECEPTION' | 'MANAGER';

export interface AuthUser {
  id: number;
  username: string;
  role: Role;
}

export const PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

// @Public() - no login needed.
export const Public = () => SetMetadata(PUBLIC_KEY, true);

// @Roles('MANAGER') - only these roles may call it.
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

// @CurrentUser() - gives the logged-in user to a controller method.
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser =>
    context.switchToHttp().getRequest().user,
);
