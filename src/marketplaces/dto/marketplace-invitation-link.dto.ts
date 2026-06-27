import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MarketplaceInvitation } from '../entities/marketplace-invitation.entity';

export class MarketplaceInvitationLinkDto {
  @ApiProperty({ type: MarketplaceInvitation })
  invitation!: MarketplaceInvitation;

  @ApiPropertyOptional({ example: 'https://t.me/your_bot/app?inviteToken=...' })
  inviteUrl!: string | null;
}
