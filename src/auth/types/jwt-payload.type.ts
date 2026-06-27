import { UserRole } from '../../users/entities/user.entity';

export interface JwtPayload {
  sub: string;
  telegramId: string | null;
  role: UserRole;
  iat?: number;
  exp?: number;
}
