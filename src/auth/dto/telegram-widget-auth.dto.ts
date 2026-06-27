import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class TelegramWidgetAuthDto {
  @ApiProperty({ example: 123456789 })
  @Type(() => Number)
  @IsInt()
  id!: number;

  @ApiProperty({ example: 'Ivan' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  first_name!: string;

  @ApiPropertyOptional({ example: 'Petrov' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  last_name?: string;

  @ApiPropertyOptional({ example: 'auto_buyer' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  username?: string;

  @ApiPropertyOptional({ example: 'https://t.me/i/userpic/320/example.jpg' })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  photo_url?: string;

  @ApiProperty({ example: 1710000000 })
  @Type(() => Number)
  @IsInt()
  auth_date!: number;

  @ApiProperty({ example: '37d7d6f3f58d7b0c...' })
  @IsString()
  @IsNotEmpty()
  hash!: string;
}
