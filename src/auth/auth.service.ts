import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

import { ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { EmailLoginDto } from './dto/email-login.dto';
import { LinkEmailPasswordDto } from './dto/link-email-password.dto';
import { RegisterEmailDto } from './dto/register-email.dto';
import { TelegramAuthDto } from './dto/telegram-auth.dto';
import { TelegramWidgetAuthDto } from './dto/telegram-widget-auth.dto';
import { AuthAttemptContext } from './types/auth-attempt-context.type';
import { JwtPayload } from './types/jwt-payload.type';
import { TelegramInitDataUser } from './types/telegram-init-data-user.type';

const scryptAsync = promisify(scrypt);

interface RefreshJwtPayload {
  sub: string;
  tokenType: 'refresh';
  iat?: number;
  exp?: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async registerWithEmail(
    registerEmailDto: RegisterEmailDto,
    context: AuthAttemptContext = {},
  ): Promise<AuthResponseDto> {
    const emailMeta = this.getSafeEmailMeta(registerEmailDto.email);
    this.logger.log(`Email registration attempt started: ${JSON.stringify({ ...context, ...emailMeta })}`);

    try {
      const passwordHash = await this.hashPassword(registerEmailDto.password);
      const user = await this.usersService.createEmailUser({
        displayName: registerEmailDto.displayName,
        email: registerEmailDto.email,
        passwordHash,
      });

      const response = await this.createAuthResponse(user);

      this.logger.log(
        `Email registration attempt succeeded: ${JSON.stringify({
          ...context,
          ...emailMeta,
          userId: response.user.id,
          role: response.user.role,
        })}`,
      );

      return response;
    } catch (error) {
      const failureMeta = JSON.stringify({
        ...context,
        ...emailMeta,
        reason: this.getErrorMessage(error),
      });

      if (error instanceof ConflictException) {
        this.logger.warn(`Email registration attempt failed: ${failureMeta}`);
      } else {
        this.logger.error(
          `Email registration attempt failed unexpectedly: ${failureMeta}`,
          this.getStack(error),
        );
      }

      throw error;
    }
  }

  async loginWithEmail(
    emailLoginDto: EmailLoginDto,
    context: AuthAttemptContext = {},
  ): Promise<AuthResponseDto> {
    const emailMeta = this.getSafeEmailMeta(emailLoginDto.email);
    this.logger.log(`Email login attempt started: ${JSON.stringify({ ...context, ...emailMeta })}`);

    try {
      const user = await this.usersService.findByEmailWithPasswordOrNull(emailLoginDto.email);

      if (!user?.passwordHash) {
        throw new UnauthorizedException('Email or password is invalid.');
      }

      const passwordMatches = await this.verifyPassword(emailLoginDto.password, user.passwordHash);

      if (!passwordMatches) {
        throw new UnauthorizedException('Email or password is invalid.');
      }

      if (!user.isActive) {
        throw new UnauthorizedException('User is inactive.');
      }

      const response = await this.createAuthResponse(user);

      this.logger.log(
        `Email login attempt succeeded: ${JSON.stringify({
          ...context,
          ...emailMeta,
          userId: response.user.id,
          role: response.user.role,
        })}`,
      );

      return response;
    } catch (error) {
      const failureMeta = JSON.stringify({
        ...context,
        ...emailMeta,
        reason: this.getErrorMessage(error),
      });

      if (error instanceof UnauthorizedException) {
        this.logger.warn(`Email login attempt failed: ${failureMeta}`);
      } else {
        this.logger.error(`Email login attempt failed unexpectedly: ${failureMeta}`, this.getStack(error));
      }

      throw error;
    }
  }

  async loginWithTelegram(
    telegramAuthDto: TelegramAuthDto,
    context: AuthAttemptContext = {},
  ): Promise<AuthResponseDto> {
    const safeInitDataMeta = this.getSafeInitDataMeta(telegramAuthDto.initData);
    const safeBotTokenMeta = this.getSafeBotTokenMeta();
    this.logger.log(
      `Telegram auth attempt started: ${JSON.stringify({
        ...context,
        ...safeInitDataMeta,
        ...safeBotTokenMeta,
      })}`,
    );

    try {
      const telegramUser = this.validateTelegramInitData(telegramAuthDto.initData);
      const user = await this.usersService.upsertTelegramUser({
        telegramId: String(telegramUser.id),
        username: telegramUser.username ?? null,
        firstName: telegramUser.first_name ?? null,
        lastName: telegramUser.last_name ?? null,
        photoUrl: telegramUser.photo_url ?? null,
      });

      const response = await this.createAuthResponse(user);

      this.logger.log(
        `Telegram auth attempt succeeded: ${JSON.stringify({
          ...context,
          telegramId: user.telegramId,
          userId: user.id,
          role: user.role,
        })}`,
      );

      return response;
    } catch (error) {
      const failureMeta = JSON.stringify({
        ...context,
        ...safeInitDataMeta,
        ...safeBotTokenMeta,
        reason: this.getErrorMessage(error),
      });

      if (error instanceof UnauthorizedException) {
        this.logger.warn(`Telegram auth attempt failed: ${failureMeta}`);
      } else {
        this.logger.error(
          `Telegram auth attempt failed unexpectedly: ${failureMeta}`,
          this.getStack(error),
        );
      }

      throw error;
    }
  }

  async loginWithTelegramWidget(
    telegramWidgetAuthDto: TelegramWidgetAuthDto,
    context: AuthAttemptContext = {},
  ): Promise<AuthResponseDto> {
    const safeTelegramWidgetMeta = this.getSafeTelegramWidgetMeta(telegramWidgetAuthDto);
    const safeBotTokenMeta = this.getSafeBotTokenMeta();
    this.logger.log(
      `Telegram widget auth attempt started: ${JSON.stringify({
        ...context,
        ...safeTelegramWidgetMeta,
        ...safeBotTokenMeta,
      })}`,
    );

    try {
      const telegramUser = this.validateTelegramWidgetAuth(telegramWidgetAuthDto);
      const user = await this.usersService.upsertTelegramUser({
        telegramId: String(telegramUser.id),
        username: telegramUser.username ?? null,
        firstName: telegramUser.first_name ?? null,
        lastName: telegramUser.last_name ?? null,
        photoUrl: telegramUser.photo_url ?? null,
      });

      const response = await this.createAuthResponse(user);

      this.logger.log(
        `Telegram widget auth attempt succeeded: ${JSON.stringify({
          ...context,
          telegramId: user.telegramId,
          userId: user.id,
          role: user.role,
        })}`,
      );

      return response;
    } catch (error) {
      const failureMeta = JSON.stringify({
        ...context,
        ...safeTelegramWidgetMeta,
        ...safeBotTokenMeta,
        reason: this.getErrorMessage(error),
      });

      if (error instanceof UnauthorizedException) {
        this.logger.warn(`Telegram widget auth attempt failed: ${failureMeta}`);
      } else {
        this.logger.error(
          `Telegram widget auth attempt failed unexpectedly: ${failureMeta}`,
          this.getStack(error),
        );
      }

      throw error;
    }
  }

  async linkEmailPassword(user: User, linkEmailPasswordDto: LinkEmailPasswordDto): Promise<User> {
    const passwordHash = await this.hashPassword(linkEmailPasswordDto.password);

    return this.usersService.linkEmailPassword(user.id, {
      email: linkEmailPasswordDto.email,
      passwordHash,
    });
  }

  async refreshAuth(refreshToken: string): Promise<AuthResponseDto> {
    try {
      const payload = await this.jwtService.verifyAsync<RefreshJwtPayload>(refreshToken, {
        secret: this.getRefreshTokenSecret(),
      });

      if (payload.tokenType !== 'refresh') {
        throw new UnauthorizedException('Invalid refresh token.');
      }

      const user = await this.usersService.findOne(payload.sub);

      if (!user.isActive) {
        throw new UnauthorizedException('User is inactive.');
      }

      return this.createAuthResponse(user);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }
  }

  private async createAuthResponse(user: User): Promise<AuthResponseDto> {
    const safeUser = await this.usersService.findOne(user.id);
    const expiresIn = Number(this.configService.get<string>('JWT_EXPIRES_IN_SECONDS', '604800'));
    const refreshExpiresIn = Number(
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN_SECONDS', '2592000'),
    );
    const payload: JwtPayload = {
      sub: safeUser.id,
      telegramId: safeUser.telegramId,
      role: safeUser.role,
    };
    const refreshPayload: RefreshJwtPayload = {
      sub: safeUser.id,
      tokenType: 'refresh',
    };
    const accessToken = await this.jwtService.signAsync(payload);
    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: this.getRefreshTokenSecret(),
      expiresIn: refreshExpiresIn,
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn,
      refreshExpiresIn,
      user: safeUser,
    };
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;

    return `scrypt$${salt}$${derivedKey.toString('hex')}`;
  }

  private async verifyPassword(password: string, passwordHash: string): Promise<boolean> {
    const [algorithm, salt, storedHashHex] = passwordHash.split('$');

    if (algorithm !== 'scrypt' || !salt || !storedHashHex) {
      return false;
    }

    const storedHash = Buffer.from(storedHashHex, 'hex');
    const derivedKey = (await scryptAsync(password, salt, storedHash.length)) as Buffer;

    if (storedHash.length !== derivedKey.length) {
      return false;
    }

    return timingSafeEqual(storedHash, derivedKey);
  }

  private getRefreshTokenSecret(): string {
    const accessTokenSecret = this.configService.get<string>('JWT_SECRET', 'change-me-in-dev');
    const refreshTokenSecret = this.configService.get<string>('JWT_REFRESH_SECRET');

    return refreshTokenSecret?.trim() || `${accessTokenSecret}:refresh`;
  }

  private validateTelegramInitData(initData: string): TelegramInitDataUser {
    const botToken = this.configService.get<string>('TELEGRAM_BOT_TOKEN');

    if (!botToken) {
      throw new UnauthorizedException('Telegram bot token is not configured.');
    }

    if (!this.isValidBotTokenFormat(botToken)) {
      throw new UnauthorizedException('Telegram bot token format is invalid.');
    }

    const params = new URLSearchParams(initData);
    const hash = params.get('hash');

    if (!hash) {
      throw new UnauthorizedException('Telegram initData hash is required.');
    }

    params.delete('hash');

    const dataCheckString = [...params.entries()]
      .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest();
    const calculatedHash = createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    if (!this.hasEqualHash(hash, calculatedHash)) {
      throw new UnauthorizedException('Telegram initData hash is invalid.');
    }

    this.validateAuthDate(params.get('auth_date'));

    const userJson = params.get('user');

    if (!userJson) {
      throw new UnauthorizedException('Telegram initData user is required.');
    }

    return this.parseTelegramUser(userJson);
  }

  private validateTelegramWidgetAuth(telegramWidgetAuthDto: TelegramWidgetAuthDto): TelegramInitDataUser {
    const botToken = this.configService.get<string>('TELEGRAM_BOT_TOKEN');

    if (!botToken) {
      throw new UnauthorizedException('Telegram bot token is not configured.');
    }

    if (!this.isValidBotTokenFormat(botToken)) {
      throw new UnauthorizedException('Telegram bot token format is invalid.');
    }

    const payload = this.getTelegramWidgetPayload(telegramWidgetAuthDto);
    const dataCheckString = Object.entries(payload)
      .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    const secretKey = createHash('sha256').update(botToken).digest();
    const calculatedHash = createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    if (!this.hasEqualHash(telegramWidgetAuthDto.hash, calculatedHash)) {
      throw new UnauthorizedException('Telegram widget hash is invalid.');
    }

    this.validateAuthDate(String(telegramWidgetAuthDto.auth_date));

    return {
      id: telegramWidgetAuthDto.id,
      username: telegramWidgetAuthDto.username,
      first_name: telegramWidgetAuthDto.first_name,
      last_name: telegramWidgetAuthDto.last_name,
      photo_url: telegramWidgetAuthDto.photo_url,
    };
  }

  private validateAuthDate(authDateValue: string | null): void {
    const authDate = authDateValue ? Number(authDateValue) : Number.NaN;

    if (!Number.isFinite(authDate)) {
      throw new UnauthorizedException('Telegram initData auth_date is invalid.');
    }

    const now = Math.floor(Date.now() / 1000);
    const maxAge = Number(this.configService.get<string>('TELEGRAM_AUTH_MAX_AGE_SECONDS', '86400'));

    if (authDate > now + 60) {
      throw new UnauthorizedException('Telegram initData auth_date is from the future.');
    }

    if (maxAge > 0 && now - authDate > maxAge) {
      throw new UnauthorizedException('Telegram initData is expired.');
    }
  }

  private parseTelegramUser(userJson: string): TelegramInitDataUser {
    let parsedUser: unknown;

    try {
      parsedUser = JSON.parse(userJson);
    } catch {
      throw new UnauthorizedException('Telegram initData user is invalid.');
    }

    if (!this.isTelegramInitDataUser(parsedUser)) {
      throw new UnauthorizedException('Telegram initData user is invalid.');
    }

    return parsedUser;
  }

  private isTelegramInitDataUser(value: unknown): value is TelegramInitDataUser {
    if (!value || typeof value !== 'object') {
      return false;
    }

    const user = value as Record<string, unknown>;

    return (
      typeof user.id === 'number' &&
      (user.username === undefined || typeof user.username === 'string') &&
      (user.first_name === undefined || typeof user.first_name === 'string') &&
      (user.last_name === undefined || typeof user.last_name === 'string') &&
      (user.photo_url === undefined || typeof user.photo_url === 'string')
    );
  }

  private hasEqualHash(actualHash: string, calculatedHash: string): boolean {
    const actual = Buffer.from(actualHash, 'hex');
    const calculated = Buffer.from(calculatedHash, 'hex');

    if (actual.length !== calculated.length) {
      return false;
    }

    return timingSafeEqual(actual, calculated);
  }

  private getSafeInitDataMeta(initData: string) {
    const params = new URLSearchParams(initData);

    return {
      hasHash: params.has('hash'),
      hasUser: params.has('user'),
      authDate: params.get('auth_date'),
    };
  }

  private getSafeTelegramWidgetMeta(telegramWidgetAuthDto: TelegramWidgetAuthDto) {
    return {
      authDate: String(telegramWidgetAuthDto.auth_date),
      hasPhotoUrl: Boolean(telegramWidgetAuthDto.photo_url),
      hasUsername: Boolean(telegramWidgetAuthDto.username),
      telegramIdFingerprint: createHash('sha256')
        .update(String(telegramWidgetAuthDto.id))
        .digest('hex')
        .slice(0, 10),
    };
  }

  private getSafeBotTokenMeta() {
    const botToken = this.configService.get<string>('TELEGRAM_BOT_TOKEN');

    if (!botToken) {
      return {
        hasBotToken: false,
      };
    }

    return {
      hasBotToken: true,
      botId: botToken.split(':')[0],
      botTokenFingerprint: createHash('sha256').update(botToken).digest('hex').slice(0, 10),
    };
  }

  private isValidBotTokenFormat(botToken: string): boolean {
    return /^\d+:[\w-]{30,}$/.test(botToken);
  }

  private getSafeEmailMeta(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const [_, domain = ''] = normalizedEmail.split('@');

    return {
      emailDomain: domain || undefined,
      emailFingerprint: createHash('sha256').update(normalizedEmail).digest('hex').slice(0, 10),
    };
  }

  private getTelegramWidgetPayload(telegramWidgetAuthDto: TelegramWidgetAuthDto): Record<string, string> {
    const payload: Record<string, string> = {
      auth_date: String(telegramWidgetAuthDto.auth_date),
      first_name: telegramWidgetAuthDto.first_name,
      id: String(telegramWidgetAuthDto.id),
    };

    if (telegramWidgetAuthDto.last_name) {
      payload.last_name = telegramWidgetAuthDto.last_name;
    }

    if (telegramWidgetAuthDto.photo_url) {
      payload.photo_url = telegramWidgetAuthDto.photo_url;
    }

    if (telegramWidgetAuthDto.username) {
      payload.username = telegramWidgetAuthDto.username;
    }

    return payload;
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return 'Unknown authorization error.';
  }

  private getStack(error: unknown): string | undefined {
    if (error instanceof Error) {
      return error.stack;
    }

    return undefined;
  }
}
