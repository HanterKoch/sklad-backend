import { User } from '../../users/entities/user.entity';
import { JwtPayload } from './jwt-payload.type';

export interface RequestWithUser {
  headers: {
    authorization?: string | string[];
  };
  auth?: JwtPayload;
  user?: User;
}
