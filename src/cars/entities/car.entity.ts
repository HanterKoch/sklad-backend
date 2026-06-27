import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Marketplace } from '../../marketplaces/entities/marketplace.entity';
import { User } from '../../users/entities/user.entity';
import { CarExpense } from './car-expense.entity';
import { CarPhoto } from './car-photo.entity';

export enum CarSteeringWheel {
  Left = 'left',
  Right = 'right',
}

export enum CarDriveType {
  Front = 'front',
  Rear = 'rear',
  All = 'all',
}

export enum CarStatus {
  Available = 'available',
  Sold = 'sold',
}

export enum CarAggregate {
  Engine = 'engine',
  Transmission = 'transmission',
  Suspension = 'suspension',
  FrontLeftDoor = 'front_left_door',
  FrontRightDoor = 'front_right_door',
  RearLeftDoor = 'rear_left_door',
  RearRightDoor = 'rear_right_door',
  Trunk = 'trunk',
  Hood = 'hood',
  Roof = 'roof',
  FrontLeftFender = 'front_left_fender',
  FrontRightFender = 'front_right_fender',
  RearLeftFender = 'rear_left_fender',
  RearRightFender = 'rear_right_fender',
}

export interface CarAggregateAssessment {
  aggregate: CarAggregate;
  rating: number;
  comment: string | null;
}

@Entity('cars')
@Index(['marketplaceId'])
export class Car {
  @ApiProperty({ example: '4f40d2a5-4d9f-4c5e-b171-02fcbf6185f5' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  @Column({ type: 'uuid', name: 'marketplace_id' })
  marketplaceId!: string;

  @ManyToOne(() => Marketplace, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'marketplace_id' })
  marketplace!: Marketplace;

  @ApiProperty({ example: 'A123AA154' })
  @Column({ type: 'varchar', length: 32, name: 'plate_number' })
  plateNumber!: string;

  @ApiProperty({ example: 'JTDBR32E530123456' })
  @Column({ type: 'varchar', length: 32, name: 'vin_code' })
  vinCode!: string;

  @ApiProperty({ example: 2500000 })
  @Column({ type: 'integer' })
  price!: number;

  @ApiProperty({ example: 2100000 })
  @Column({ type: 'integer', default: 0, name: 'purchase_price' })
  purchasePrice!: number;

  @ApiProperty({ example: 'Toyota' })
  @Column({ type: 'varchar', length: 120 })
  brand!: string;

  @ApiProperty({ example: 'Camry' })
  @Column({ type: 'varchar', length: 120 })
  model!: string;

  @ApiProperty({ example: 'sedan' })
  @Column({ type: 'varchar', length: 80, name: 'body_type' })
  bodyType!: string;

  @ApiProperty({ example: 74000 })
  @Column({ type: 'integer' })
  mileage!: number;

  @ApiProperty({ enum: CarSteeringWheel })
  @Column({
    type: 'enum',
    enum: CarSteeringWheel,
    name: 'steering_wheel',
  })
  steeringWheel!: CarSteeringWheel;

  @ApiProperty({ enum: CarDriveType })
  @Column({
    type: 'enum',
    enum: CarDriveType,
    name: 'drive_type',
  })
  driveType!: CarDriveType;

  @ApiProperty({ example: 2021 })
  @Column({ type: 'integer', name: 'production_year' })
  productionYear!: number;

  @ApiProperty({ enum: CarStatus, default: CarStatus.Available })
  @Column({
    type: 'enum',
    enum: CarStatus,
    default: CarStatus.Available,
  })
  status!: CarStatus;

  @ApiPropertyOptional({ example: '2f176ade-2efe-4a79-8a88-c1ff90746f99', nullable: true })
  @Column({ type: 'uuid', nullable: true, name: 'buyer_id' })
  buyerId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'buyer_id' })
  buyer!: User | null;

  @ApiPropertyOptional({ example: '2f176ade-2efe-4a79-8a88-c1ff90746f99', nullable: true })
  @Column({ type: 'uuid', nullable: true, name: 'sold_by_id' })
  soldById!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sold_by_id' })
  soldBy!: User | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'timestamptz', nullable: true, name: 'sold_at' })
  soldAt!: Date | null;

  @ApiProperty({ isArray: true })
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb", name: 'aggregate_assessments' })
  aggregateAssessments!: CarAggregateAssessment[];

  @ApiProperty({ type: () => CarPhoto, isArray: true })
  @OneToMany(() => CarPhoto, (photo) => photo.car)
  photos!: CarPhoto[];

  @ApiProperty({ type: () => CarExpense, isArray: true })
  @OneToMany(() => CarExpense, (expense) => expense.car)
  expenses!: CarExpense[];

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
