import { ApiProperty } from '@nestjs/swagger';

import { User } from '../../users/entities/user.entity';

export class AuthResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken!: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  refreshToken!: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType!: 'Bearer';

  @ApiProperty({
    example: 604800,
    description: 'Access token lifetime in seconds.',
  })
  expiresIn!: number;

  @ApiProperty({
    example: 2592000,
    description: 'Refresh token lifetime in seconds.',
  })
  refreshExpiresIn!: number;

  @ApiProperty({ type: User })
  user!: User;
}
