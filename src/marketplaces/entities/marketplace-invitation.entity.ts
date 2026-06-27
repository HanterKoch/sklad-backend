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
import { MarketplaceMemberRole } from './marketplace-member.entity';
import { Marketplace } from './marketplace.entity';

export enum MarketplaceInvitationStatus {
  Pending = 'pending',
  Accepted = 'accepted',
  Declined = 'declined',
  Expired = 'expired',
}

@Entity('marketplace_invitations')
export class MarketplaceInvitation {
  @ApiProperty({ example: '7fb0f07f-5b52-4947-9bdb-4d829be3b9b5' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  @Column({ type: 'uuid', name: 'marketplace_id' })
  marketplaceId!: string;

  @ManyToOne(() => Marketplace, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'marketplace_id' })
  marketplace!: Marketplace;

  @ApiProperty({ example: '2f176ade-2efe-4a79-8a88-c1ff90746f99' })
  @Column({ type: 'uuid', name: 'inviter_id' })
  inviterId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'inviter_id' })
  inviter!: User;

  @ApiProperty({ enum: MarketplaceMemberRole, example: MarketplaceMemberRole.Manager })
  @Column({ type: 'enum', enum: MarketplaceMemberRole })
  role!: MarketplaceMemberRole;

  @ApiProperty()
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 128 })
  token!: string;

  @ApiProperty({ enum: MarketplaceInvitationStatus, default: MarketplaceInvitationStatus.Pending })
  @Column({
    type: 'enum',
    enum: MarketplaceInvitationStatus,
    default: MarketplaceInvitationStatus.Pending,
  })
  status!: MarketplaceInvitationStatus;

  @ApiProperty({ nullable: true })
  @Column({ type: 'uuid', nullable: true, name: 'responded_by_id' })
  respondedById!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'responded_by_id' })
  respondedBy!: User | null;

  @ApiProperty({ nullable: true })
  @Column({ type: 'timestamptz', nullable: true, name: 'responded_at' })
  respondedAt!: Date | null;

  @ApiProperty()
  @Column({ type: 'timestamptz', name: 'expires_at' })
  expiresAt!: Date;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
