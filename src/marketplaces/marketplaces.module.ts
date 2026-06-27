import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { Car } from '../cars/entities/car.entity';
import { UsersModule } from '../users/users.module';
import { MarketplaceInvitation } from './entities/marketplace-invitation.entity';
import { MarketplaceMember } from './entities/marketplace-member.entity';
import { Marketplace } from './entities/marketplace.entity';
import { MarketplacesController } from './marketplaces.controller';
import { MarketplacesService } from './marketplaces.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Marketplace, MarketplaceMember, MarketplaceInvitation, Car]),
    AuthModule,
    UsersModule,
  ],
  controllers: [MarketplacesController],
  providers: [MarketplacesService],
  exports: [MarketplacesService],
})
export class MarketplacesModule {}
