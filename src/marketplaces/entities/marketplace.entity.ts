import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from '../../users/entities/user.entity';
import { MarketplaceMember } from './marketplace-member.entity';

@Entity('marketplaces')
export class Marketplace {
  @ApiProperty({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'Auto City Novosibirsk' })
  @Column({ type: 'varchar', length: 160 })
  name!: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'varchar', length: 1000, nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ example: 'Novosibirsk', nullable: true })
  @Column({ type: 'varchar', length: 120, nullable: true })
  city!: string | null;

  @ApiPropertyOptional({ example: '10 Avtomobilnaya Street', nullable: true })
  @Column({ type: 'varchar', length: 255, nullable: true })
  address!: string | null;

  @ApiPropertyOptional({ example: '+73831234567', nullable: true })
  @Column({ type: 'varchar', length: 32, nullable: true })
  phone!: string | null;

  @ApiProperty({ example: '2f176ade-2efe-4a79-8a88-c1ff90746f99' })
  @Column({ type: 'uuid', name: 'owner_id' })
  ownerId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner!: User;

  @OneToMany(() => MarketplaceMember, (member) => member.marketplace)
  members!: MarketplaceMember[];

  @ApiProperty({ default: true })
  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @ApiProperty({ default: 100, example: 100 })
  @Column({ type: 'int', default: 100, name: 'car_limit' })
  carLimit!: number;

  @ApiProperty({ default: 0, description: 'Monthly rent price for one car place.', example: 15000 })
  @Column({ type: 'int', default: 0, name: 'place_rent_price' })
  placeRentPrice!: number;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
