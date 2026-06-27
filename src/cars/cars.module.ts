import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { MarketplacesModule } from '../marketplaces/marketplaces.module';
import { UsersModule } from '../users/users.module';
import { CarsController } from './cars.controller';
import { CarsService } from './cars.service';
import { CarExpense } from './entities/car-expense.entity';
import { CarPhoto } from './entities/car-photo.entity';
import { Car } from './entities/car.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Car, CarPhoto, CarExpense]),
    AuthModule,
    UsersModule,
    MarketplacesModule,
  ],
  controllers: [CarsController],
  providers: [CarsService],
})
export class CarsModule {}
