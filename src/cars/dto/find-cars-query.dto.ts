import { IsOptional, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class FindCarsQueryDto {
  @ApiPropertyOptional({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  @IsOptional()
  @IsUUID()
  marketplaceId?: string;
}
