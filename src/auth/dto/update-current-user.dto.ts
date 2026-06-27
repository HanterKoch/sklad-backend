import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateCurrentUserDto {
  @ApiProperty({ example: 'Ivan Petrov', maxLength: 160 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  displayName!: string;
}
