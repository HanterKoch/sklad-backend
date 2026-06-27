import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

export enum InvitableMarketplaceRole {
  Admin = 'admin',
  Manager = 'manager',
}

export class CreateMarketplaceInvitationDto {
  @ApiProperty({ enum: InvitableMarketplaceRole, example: InvitableMarketplaceRole.Manager })
  @IsEnum(InvitableMarketplaceRole)
  role!: InvitableMarketplaceRole;
}
