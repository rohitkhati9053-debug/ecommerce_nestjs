export type UserRole = 'user' | 'admin';

export interface AuthUser {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface JwtPayload extends AuthUser {
  sub: string;
}
