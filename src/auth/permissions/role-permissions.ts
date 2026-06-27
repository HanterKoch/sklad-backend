import { UserRole } from '../../users/entities/user.entity';
import { Permission } from './permission.enum';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.Client]: [],
  [UserRole.Manager]: [Permission.UsersRead],
  [UserRole.Admin]: [
    Permission.UsersCreate,
    Permission.UsersRead,
    Permission.UsersUpdate,
    Permission.UsersDelete,
  ],
};
