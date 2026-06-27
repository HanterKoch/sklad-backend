import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, Max, Min } from 'class-validator';

import { CarExpenseType } from '../entities/car-expense.entity';

export class CreateCarExpenseDto {
  @ApiProperty({ enum: CarExpenseType })
  @IsEnum(CarExpenseType)
  type!: CarExpenseType;

  @ApiProperty({ example: 35000, minimum: 0, maximum: 10000000 })
  @IsInt()
  @Min(0)
  @Max(10000000)
  price!: number;
}
