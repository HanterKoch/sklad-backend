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
import { ApiPropertyOptional } from '@nestjs/swagger';

import { CarDriveType, CarStatus, CarSteeringWheel } from '../entities/car.entity';
import { CarAggregateAssessmentDto } from './create-car.dto';

export class UpdateCarDto {
  @ApiPropertyOptional({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  @IsOptional()
  @IsUUID()
  marketplaceId?: string;

  @ApiPropertyOptional({ example: 'A123AA154' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  plateNumber?: string;

  @ApiPropertyOptional({ example: 'JTDBR32E530123456' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  vinCode?: string;

  @ApiPropertyOptional({ example: 2500000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  price?: number;

  @ApiPropertyOptional({ example: 2100000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  purchasePrice?: number;

  @ApiPropertyOptional({ example: 'Toyota' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  brand?: string;

  @ApiPropertyOptional({ example: 'Camry' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  model?: string;

  @ApiPropertyOptional({ example: 'sedan' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  bodyType?: string;

  @ApiPropertyOptional({ example: 74000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  mileage?: number;

  @ApiPropertyOptional({ enum: CarSteeringWheel })
  @IsOptional()
  @IsEnum(CarSteeringWheel)
  steeringWheel?: CarSteeringWheel;

  @ApiPropertyOptional({ enum: CarDriveType })
  @IsOptional()
  @IsEnum(CarDriveType)
  driveType?: CarDriveType;

  @ApiPropertyOptional({ example: 2021 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1900)
  @Max(2100)
  productionYear?: number;

  @ApiPropertyOptional({ enum: CarStatus })
  @IsOptional()
  @IsEnum(CarStatus)
  status?: CarStatus;

  @ApiPropertyOptional({ type: CarAggregateAssessmentDto, isArray: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CarAggregateAssessmentDto)
  aggregateAssessments?: CarAggregateAssessmentDto[];
}
