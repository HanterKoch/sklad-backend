import { Body, Controller, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';

import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { AuthResponseDto } from './dto/auth-response.dto';
import { EmailLoginDto } from './dto/email-login.dto';
import { LinkEmailPasswordDto } from './dto/link-email-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterEmailDto } from './dto/register-email.dto';
import { TelegramAuthDto } from './dto/telegram-auth.dto';
import { TelegramWidgetAuthDto } from './dto/telegram-widget-auth.dto';
import { UpdateCurrentUserDto } from './dto/update-current-user.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AuthAttemptContext } from './types/auth-attempt-context.type';

interface AuthRequest {
  ip?: string;
  headers: {
    'user-agent'?: string | string[];
  };
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Post('register')
  @ApiOkResponse({ type: AuthResponseDto })
  registerWithEmail(
    @Body() registerEmailDto: RegisterEmailDto,
    @Req() request: AuthRequest,
  ): Promise<AuthResponseDto> {
    return this.authService.registerWithEmail(
      registerEmailDto,
      this.getAuthAttemptContext(request),
    );
  }

  @Post('login')
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse({ description: 'Email or password is invalid.' })
  loginWithEmail(
    @Body() emailLoginDto: EmailLoginDto,
    @Req() request: AuthRequest,
  ): Promise<AuthResponseDto> {
    return this.authService.loginWithEmail(emailLoginDto, this.getAuthAttemptContext(request));
  }

  @Post('telegram')
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse({ description: 'Telegram initData is invalid or expired.' })
  loginWithTelegram(
    @Body() telegramAuthDto: TelegramAuthDto,
    @Req() request: AuthRequest,
  ): Promise<AuthResponseDto> {
    return this.authService.loginWithTelegram(telegramAuthDto, this.getAuthAttemptContext(request));
  }

  @Post('telegram-widget')
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse({ description: 'Telegram login data is invalid or expired.' })
  loginWithTelegramWidget(
    @Body() telegramWidgetAuthDto: TelegramWidgetAuthDto,
    @Req() request: AuthRequest,
  ): Promise<AuthResponseDto> {
    return this.authService.loginWithTelegramWidget(
      telegramWidgetAuthDto,
      this.getAuthAttemptContext(request),
    );
  }

  @Post('refresh')
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse({ description: 'Refresh token is invalid or expired.' })
  refresh(@Body() refreshTokenDto: RefreshTokenDto): Promise<AuthResponseDto> {
    return this.authService.refreshAuth(refreshTokenDto.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: User })
  me(@CurrentUser() user: User): User {
    return user;
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: User })
  updateMe(@CurrentUser() user: User, @Body() updateCurrentUserDto: UpdateCurrentUserDto): Promise<User> {
    return this.usersService.update(user.id, {
      displayName: updateCurrentUserDto.displayName.trim(),
    });
  }

  @Patch('me/credentials')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: User })
  linkEmailPassword(
    @CurrentUser() user: User,
    @Body() linkEmailPasswordDto: LinkEmailPasswordDto,
  ): Promise<User> {
    return this.authService.linkEmailPassword(user, linkEmailPasswordDto);
  }

  private getAuthAttemptContext(request: AuthRequest): AuthAttemptContext {
    const userAgent = request.headers['user-agent'];

    return {
      ip: request.ip,
      userAgent: Array.isArray(userAgent) ? userAgent[0] : userAgent,
    };
  }
}
