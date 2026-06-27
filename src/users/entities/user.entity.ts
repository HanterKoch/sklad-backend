import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum UserRole {
  Client = 'client',
  Manager = 'manager',
  Admin = 'admin',
}

export enum UserAuthProvider {
  Telegram = 'telegram',
  Email = 'email',
}

@Entity('users')
export class User {
  @ApiProperty({ example: '2f176ade-2efe-4a79-8a88-c1ff90746f99' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiPropertyOptional({ example: '123456789', nullable: true })
  @Column({ type: 'bigint', unique: true, name: 'telegram_id', nullable: true })
  telegramId!: string | null;

  @ApiPropertyOptional({ example: 'buyer@example.com', nullable: true })
  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'password_hash', select: false })
  passwordHash!: string | null;

  @ApiPropertyOptional({ example: 'auto_buyer', nullable: true })
  @Column({ type: 'varchar', length: 64, nullable: true })
  username!: string | null;

  @ApiPropertyOptional({ example: 'Ivan', nullable: true })
  @Column({ type: 'varchar', length: 128, nullable: true, name: 'first_name' })
  firstName!: string | null;

  @ApiPropertyOptional({ example: 'Petrov', nullable: true })
  @Column({ type: 'varchar', length: 128, nullable: true, name: 'last_name' })
  lastName!: string | null;

  @ApiPropertyOptional({ example: 'Ivan Petrov', nullable: true })
  @Column({ type: 'varchar', length: 160, nullable: true, name: 'display_name' })
  displayName!: string | null;

  @ApiPropertyOptional({ example: '+79991234567', nullable: true })
  @Column({ type: 'varchar', length: 32, nullable: true })
  phone!: string | null;

  @ApiPropertyOptional({ example: 'https://t.me/i/userpic/320/example.jpg', nullable: true })
  @Column({ type: 'varchar', length: 512, nullable: true, name: 'photo_url' })
  photoUrl!: string | null;

  @ApiProperty({ enum: UserRole, default: UserRole.Client })
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.Client,
  })
  role!: UserRole;

  @ApiProperty({ enum: UserAuthProvider, default: UserAuthProvider.Telegram })
  @Column({
    type: 'enum',
    enum: UserAuthProvider,
    default: UserAuthProvider.Telegram,
    name: 'auth_provider',
  })
  authProvider!: UserAuthProvider;

  @ApiProperty({ default: true })
  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
