import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../users/entities/user.entity';
import { CreateMarketplaceInvitationDto } from './dto/create-marketplace-invitation.dto';
import { CreateMarketplaceDto } from './dto/create-marketplace.dto';
import { MarketplaceMonthlyStatsDto } from './dto/marketplace-monthly-stats.dto';
import { MarketplaceInvitationLinkDto } from './dto/marketplace-invitation-link.dto';
import { UpdateMarketplaceDto } from './dto/update-marketplace.dto';
import { MarketplaceInvitation } from './entities/marketplace-invitation.entity';
import { MarketplaceMember } from './entities/marketplace-member.entity';
import { Marketplace } from './entities/marketplace.entity';
import { MarketplacesService } from './marketplaces.service';

@ApiTags('marketplaces')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('marketplaces')
export class MarketplacesController {
  constructor(private readonly marketplacesService: MarketplacesService) {}

  @Post()
  @ApiCreatedResponse({ type: Marketplace })
  create(
    @CurrentUser() user: User,
    @Body() createMarketplaceDto: CreateMarketplaceDto,
  ): Promise<Marketplace> {
    return this.marketplacesService.create(user, createMarketplaceDto);
  }

  @Get()
  @ApiOkResponse({ type: Marketplace, isArray: true })
  findMine(@CurrentUser() user: User): Promise<Marketplace[]> {
    return this.marketplacesService.findMine(user);
  }

  @Get('invitations/:token')
  @ApiOkResponse({ type: MarketplaceInvitation })
  findInvitationByToken(
    @CurrentUser() user: User,
    @Param('token') token: string,
  ): Promise<MarketplaceInvitation> {
    return this.marketplacesService.findInvitationByToken(user, token);
  }

  @Get('stats/monthly')
  @ApiOkResponse({ type: MarketplaceMonthlyStatsDto })
  getMonthlyStats(@CurrentUser() user: User): Promise<MarketplaceMonthlyStatsDto> {
    return this.marketplacesService.getMonthlyStats(user);
  }

  @Post('invitations/:token/accept')
  @ApiCreatedResponse({ type: MarketplaceMember })
  acceptInvitation(
    @CurrentUser() user: User,
    @Param('token') token: string,
  ): Promise<MarketplaceMember> {
    return this.marketplacesService.acceptInvitation(user, token);
  }

  @Post('invitations/:token/decline')
  @ApiOkResponse({ type: MarketplaceInvitation })
  declineInvitation(
    @CurrentUser() user: User,
    @Param('token') token: string,
  ): Promise<MarketplaceInvitation> {
    return this.marketplacesService.declineInvitation(user, token);
  }

  @Get(':id')
  @ApiOkResponse({ type: Marketplace })
  findOne(@CurrentUser() user: User, @Param('id') id: string): Promise<Marketplace> {
    return this.marketplacesService.findOne(user, id);
  }

  @Patch(':id')
  @ApiOkResponse({ type: Marketplace })
  update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() updateMarketplaceDto: UpdateMarketplaceDto,
  ): Promise<Marketplace> {
    return this.marketplacesService.update(user, id, updateMarketplaceDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Marketplace deleted.' })
  remove(@CurrentUser() user: User, @Param('id') id: string): Promise<void> {
    return this.marketplacesService.remove(user, id);
  }

  @Post(':id/invitations')
  @ApiCreatedResponse({ type: MarketplaceInvitationLinkDto })
  createInvitation(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() createInvitationDto: CreateMarketplaceInvitationDto,
  ): Promise<MarketplaceInvitationLinkDto> {
    return this.marketplacesService.createInvitation(user, id, createInvitationDto);
  }
}
