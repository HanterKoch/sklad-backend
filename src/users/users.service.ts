import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserAuthProvider, UserRole } from './entities/user.entity';

export interface UpsertTelegramUserInput {
  telegramId: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  photoUrl: string | null;
}

export interface CreateEmailUserInput {
  displayName: string;
  email: string;
  passwordHash: string;
}

export interface LinkEmailPasswordInput {
  email: string;
  passwordHash: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const existingUser = await this.usersRepository.findOne({
      where: { telegramId: createUserDto.telegramId },
    });

    if (existingUser) {
      throw new ConflictException('User with this Telegram id already exists.');
    }

    const user = this.usersRepository.create(createUserDto);
    return this.usersRepository.save(user);
  }

  findAll(): Promise<User[]> {
    return this.usersRepository.find({
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  async findByTelegramId(telegramId: string): Promise<User> {
    const user = await this.findByTelegramIdOrNull(telegramId);

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  findByTelegramIdOrNull(telegramId: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { telegramId } });
  }

  findByEmailOrNull(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email: this.normalizeEmail(email) },
    });
  }

  findByEmailWithPasswordOrNull(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: this.normalizeEmail(email) })
      .getOne();
  }

  async upsertTelegramUser(input: UpsertTelegramUserInput): Promise<User> {
    const existingUser = await this.findByTelegramIdOrNull(input.telegramId);

    if (existingUser) {
      Object.assign(existingUser, {
        username: input.username,
        firstName: input.firstName,
        lastName: input.lastName,
        photoUrl: input.photoUrl,
        authProvider: UserAuthProvider.Telegram,
        isActive: true,
      });

      return this.usersRepository.save(existingUser);
    }

    const user = this.usersRepository.create({
      telegramId: input.telegramId,
      username: input.username,
      firstName: input.firstName,
      lastName: input.lastName,
      photoUrl: input.photoUrl,
      role: UserRole.Client,
      authProvider: UserAuthProvider.Telegram,
      isActive: true,
    });

    return this.usersRepository.save(user);
  }

  async createEmailUser(input: CreateEmailUserInput): Promise<User> {
    const normalizedEmail = this.normalizeEmail(input.email);
    const existingUser = await this.findByEmailOrNull(normalizedEmail);

    if (existingUser) {
      throw new ConflictException('User with this email already exists.');
    }

    const user = this.usersRepository.create({
      email: normalizedEmail,
      passwordHash: input.passwordHash,
      displayName: input.displayName.trim(),
      role: UserRole.Client,
      authProvider: UserAuthProvider.Email,
      isActive: true,
    });

    return this.usersRepository.save(user);
  }

  async linkEmailPassword(id: string, input: LinkEmailPasswordInput): Promise<User> {
    const user = await this.findOne(id);
    const normalizedEmail = this.normalizeEmail(input.email);
    const existingUser = await this.findByEmailOrNull(normalizedEmail);

    if (existingUser && existingUser.id !== user.id) {
      throw new ConflictException('User with this email already exists.');
    }

    Object.assign(user, {
      email: normalizedEmail,
      passwordHash: input.passwordHash,
      authProvider: user.telegramId ? user.authProvider : UserAuthProvider.Email,
      isActive: true,
    });

    return this.usersRepository.save(user);
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    Object.assign(user, updateUserDto);

    return this.usersRepository.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.usersRepository.remove(user);
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
