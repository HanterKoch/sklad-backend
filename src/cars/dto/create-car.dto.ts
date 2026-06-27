import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CarAggregate, CarDriveType, CarStatus, CarSteeringWheel } from '../entities/car.entity';

export class CarAggregateAssessmentDto {
  @ApiProperty({ enum: CarAggregate })
  @IsEnum(CarAggregate)
  aggregate!: CarAggregate;

  @ApiProperty({ minimum: 1, maximum: 5, example: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

export class CreateCarDto {
  @ApiProperty({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  @IsUUID()
  marketplaceId!: string;

  @ApiProperty({ example: 'A123AA154' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  plateNumber!: string;

  @ApiProperty({ example: 'JTDBR32E530123456' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  vinCode!: string;

  @ApiProperty({ example: 2500000 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  price!: number;

  @ApiProperty({ example: 2100000 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  purchasePrice!: number;

  @ApiProperty({ example: 'Toyota' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  brand!: string;

  @ApiProperty({ example: 'Camry' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  model!: string;

  @ApiProperty({ example: 'sedan' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  bodyType!: string;

  @ApiProperty({ example: 74000 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  mileage!: number;

  @ApiProperty({ enum: CarSteeringWheel })
  @IsEnum(CarSteeringWheel)
  steeringWheel!: CarSteeringWheel;

  @ApiProperty({ enum: CarDriveType })
  @IsEnum(CarDriveType)
  driveType!: CarDriveType;

  @ApiProperty({ example: 2021 })
  @Type(() => Number)
  @IsInt()
  @Min(1900)
  @Max(2100)
  productionYear!: number;

  @ApiProperty({ enum: CarStatus, default: CarStatus.Available })
  @IsEnum(CarStatus)
  status: CarStatus = CarStatus.Available;

  @ApiPropertyOptional({ type: CarAggregateAssessmentDto, isArray: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CarAggregateAssessmentDto)
  aggregateAssessments?: CarAggregateAssessmentDto[];
}
