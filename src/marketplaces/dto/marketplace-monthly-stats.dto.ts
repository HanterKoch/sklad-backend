import { ApiProperty } from '@nestjs/swagger';

export class MarketplaceMonthlyStatsItemDto {
  @ApiProperty({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  marketplaceId!: string;

  @ApiProperty({ example: 'Auto City Novosibirsk' })
  marketplaceName!: string;

  @ApiProperty({ example: '2026-04' })
  month!: string;

  @ApiProperty({ example: 8 })
  boughtCars!: number;

  @ApiProperty({ example: 5 })
  soldCars!: number;

  @ApiProperty({ example: 12500000 })
  salesAmount!: number;

  @ApiProperty({ example: 10400000 })
  purchaseAmount!: number;

  @ApiProperty({ example: 82500 })
  rentAmount!: number;

  @ApiProperty({ example: 275000 })
  expensesAmount!: number;

  @ApiProperty({ example: 2017500 })
  profit!: number;
}

export class MarketplaceMonthlyStatsDto {
  @ApiProperty({ example: 24 })
  totalBoughtCars!: number;

  @ApiProperty({ example: 18 })
  totalSoldCars!: number;

  @ApiProperty({ type: MarketplaceMonthlyStatsItemDto, isArray: true })
  marketplaces!: MarketplaceMonthlyStatsItemDto[];
}
