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
import { Car } from './car.entity';

export enum CarExpenseType {
  Repair = 'repair',
  Parts = 'parts',
  Diagnostics = 'diagnostics',
  Transport = 'transport',
  Wash = 'wash',
  Documents = 'documents',
  Other = 'other',
}

@Entity('car_expenses')
@Index(['carId'])
@Index(['createdById'])
export class CarExpense {
  @ApiProperty({ example: '9fa640fb-4d9b-4024-b79e-099b73ab2bc5' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: '4f40d2a5-4d9f-4c5e-b171-02fcbf6185f5' })
  @Column({ type: 'uuid', name: 'car_id' })
  carId!: string;

  @ManyToOne(() => Car, (car) => car.expenses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'car_id' })
  car!: Car;

  @ApiProperty({ enum: CarExpenseType })
  @Column({
    type: 'enum',
    enum: CarExpenseType,
  })
  type!: CarExpenseType;

  @ApiProperty({ example: 35000 })
  @Column({ type: 'integer' })
  price!: number;

  @ApiProperty({ example: '2f176ade-2efe-4a79-8a88-c1ff90746f99', nullable: true })
  @Column({ type: 'uuid', nullable: true, name: 'created_by_id' })
  createdById!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by_id' })
  createdBy!: User | null;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
