import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Car } from './car.entity';

@Entity('car_photos')
export class CarPhoto {
  @ApiProperty({ example: '4f40d2a5-4d9f-4c5e-b171-02fcbf6185f5' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  @Column({ type: 'uuid', name: 'car_id' })
  carId!: string;

  @ManyToOne(() => Car, (car) => car.photos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'car_id' })
  car!: Car;

  @ApiProperty({ example: 'cc0d337a-3fd9-4f0d-b5b0-9531e708a9de' })
  @Column({ type: 'uuid', name: 'marketplace_id' })
  marketplaceId!: string;

  @ApiProperty({ example: '1712920000000-a1b2c3d4.jpg' })
  @Column({ type: 'varchar', length: 255, name: 'file_name' })
  fileName!: string;

  @ApiProperty({ example: 'marketplaces/.../cars/.../1712920000000-a1b2c3d4.jpg' })
  @Column({ type: 'varchar', length: 1000, name: 'relative_path' })
  relativePath!: string;

  @ApiProperty({ example: '/uploads/marketplaces/.../cars/.../1712920000000-a1b2c3d4.jpg' })
  @Column({ type: 'varchar', length: 1200 })
  url!: string;

  @ApiProperty({ example: 'image/jpeg' })
  @Column({ type: 'varchar', length: 128, name: 'mime_type' })
  mimeType!: string;

  @ApiProperty({ example: 248102 })
  @Column({ type: 'integer' })
  size!: number;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
