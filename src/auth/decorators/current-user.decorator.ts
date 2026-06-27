import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { User } from '../../users/entities/user.entity';
import { RequestWithUser } from '../types/request-with-user.type';

export const CurrentUser = createParamDecorator<keyof User | undefined>(
  (data, context: ExecutionContext): User | User[keyof User] | undefined => {
    const request = context.switchToHttp().getRequest<RequestWithUser>();

    if (!data) {
      return request.user;
    }

    return request.user?.[data];
  },
);
