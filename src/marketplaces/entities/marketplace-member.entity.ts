import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from '../../users/entities/user.entity';
import { Marketplace } from './marketplace.entity';

export enum MarketplaceMemberRole {
  Owner = 'owner',
  Admin = 'admin',
  Manager = 'manager',
}

@Entity('marketplace_members')
@Index(['marketplaceId', 'userId'], { unique: true })
export class MarketplaceMember {
  @ApiProperty({ example: '3b7eb2db-cc67-4eaa-9655-c8cbb72d7b11' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  @Column({ type: 'uuid', name: 'marketplace_id' })
  marketplaceId!: string;

  @ManyToOne(() => Marketplace, (marketplace) => marketplace.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'marketplace_id' })
  marketplace!: Marketplace;

  @ApiProperty({ example: '2f176ade-2efe-4a79-8a88-c1ff90746f99' })
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ApiProperty({ enum: MarketplaceMemberRole, default: MarketplaceMemberRole.Manager })
  @Column({
    type: 'enum',
    enum: MarketplaceMemberRole,
    default: MarketplaceMemberRole.Manager,
  })
  role!: MarketplaceMemberRole;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
