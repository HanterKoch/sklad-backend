import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class TelegramAuthDto {
  @ApiProperty({
    description: 'Raw Telegram Mini App initData string from window.Telegram.WebApp.initData.',
    example: 'query_id=AA...&user=%7B%22id%22%3A123456789%7D&auth_date=1710000000&hash=...',
  })
  @IsString()
  @IsNotEmpty()
  initData!: string;
}
