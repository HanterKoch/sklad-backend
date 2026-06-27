import { promises as fs } from 'fs';
import { join } from 'path';
import { randomBytes } from 'crypto';

import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import sharp = require('sharp');
import { FindOptionsWhere, In, Not, Repository } from 'typeorm';

import { MarketplacesService } from '../marketplaces/marketplaces.service';
import { User } from '../users/entities/user.entity';
import { CreateCarExpenseDto } from './dto/create-car-expense.dto';
import { CarAggregateAssessmentDto, CreateCarDto } from './dto/create-car.dto';
import { FindCarsQueryDto } from './dto/find-cars-query.dto';
import { UpdateCarDto } from './dto/update-car.dto';
import { CarExpense } from './entities/car-expense.entity';
import { CarPhoto } from './entities/car-photo.entity';
import { Car, CarAggregate, CarAggregateAssessment, CarStatus } from './entities/car.entity';

const CAR_AGGREGATES = Object.values(CarAggregate);
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

@Injectable()
export class CarsService {
  constructor(
    private readonly configService: ConfigService,
    private readonly marketplacesService: MarketplacesService,
    @InjectRepository(Car)
    private readonly carsRepository: Repository<Car>,
    @InjectRepository(CarPhoto)
    private readonly carPhotosRepository: Repository<CarPhoto>,
    @InjectRepository(CarExpense)
    private readonly carExpensesRepository: Repository<CarExpense>,
  ) {}

  async create(user: User, createCarDto: CreateCarDto): Promise<Car> {
    await this.marketplacesService.ensureCanManage(user, createCarDto.marketplaceId);
    if (createCarDto.status !== CarStatus.Sold) {
      await this.ensureMarketplaceCarLimit(createCarDto.marketplaceId);
    }

    const car = this.carsRepository.create({
      ...createCarDto,
      buyerId: user.id,
      soldById: createCarDto.status === CarStatus.Sold ? user.id : null,
      soldAt: createCarDto.status === CarStatus.Sold ? new Date() : null,
      aggregateAssessments: this.normalizeAggregateAssessments(createCarDto.aggregateAssessments),
    });
    const savedCar = await this.carsRepository.save(car);

    return this.findOne(user, savedCar.id);
  }

  async findMine(user: User, query: FindCarsQueryDto): Promise<Car[]> {
    if (query.marketplaceId) {
      await this.marketplacesService.ensureMember(user, query.marketplaceId);

      return this.carsRepository.find({
        where: { marketplaceId: query.marketplaceId },
        relations: {
          marketplace: true,
          buyer: true,
          soldBy: true,
          photos: true,
          expenses: {
            createdBy: true,
          },
        },
        order: {
          createdAt: 'DESC',
          expenses: {
            createdAt: 'DESC',
          },
        },
      });
    }

    const marketplaces = await this.marketplacesService.findMine(user);
    const marketplaceIds = marketplaces.map((marketplace) => marketplace.id);

    if (marketplaceIds.length === 0) {
      return [];
    }

    return this.carsRepository.find({
      where: { marketplaceId: In(marketplaceIds) },
      relations: {
        marketplace: true,
        buyer: true,
        soldBy: true,
        photos: true,
        expenses: {
          createdBy: true,
        },
      },
      order: {
        createdAt: 'DESC',
        expenses: {
          createdAt: 'DESC',
        },
      },
    });
  }

  async findOne(user: User, carId: string): Promise<Car> {
    const car = await this.getCarOrThrow(carId);
    await this.marketplacesService.ensureMember(user, car.marketplaceId);

    return car;
  }

  async findRecentActions(user: User): Promise<Car[]> {
    const marketplaces = await this.marketplacesService.findMine(user);
    const marketplaceIds = marketplaces.map((marketplace) => marketplace.id);

    if (marketplaceIds.length === 0) {
      return [];
    }

    return this.carsRepository.find({
      where: [
        { marketplaceId: In(marketplaceIds), buyerId: user.id },
        { marketplaceId: In(marketplaceIds), soldById: user.id },
      ],
      relations: {
        marketplace: true,
        buyer: true,
        soldBy: true,
        photos: true,
        expenses: {
          createdBy: true,
        },
      },
      order: {
        updatedAt: 'DESC',
        createdAt: 'DESC',
        expenses: {
          createdAt: 'DESC',
        },
      },
      take: 8,
    });
  }

  async addExpense(
    user: User,
    carId: string,
    createCarExpenseDto: CreateCarExpenseDto,
  ): Promise<Car> {
    const car = await this.getCarOrThrow(carId);
    await this.marketplacesService.ensureMember(user, car.marketplaceId);

    const expense = this.carExpensesRepository.create({
      carId: car.id,
      type: createCarExpenseDto.type,
      price: createCarExpenseDto.price,
      createdById: user.id,
    });
    await this.carExpensesRepository.save(expense);

    return this.findOne(user, car.id);
  }

  async update(user: User, carId: string, updateCarDto: UpdateCarDto): Promise<Car> {
    const car = await this.getCarOrThrow(carId);
    await this.marketplacesService.ensureCanManage(user, car.marketplaceId);
    const previousStatus = car.status;
    const targetMarketplaceId = updateCarDto.marketplaceId ?? car.marketplaceId;
    const nextStatus = updateCarDto.status ?? car.status;

    if (updateCarDto.marketplaceId && updateCarDto.marketplaceId !== car.marketplaceId) {
      await this.marketplacesService.ensureCanManage(user, updateCarDto.marketplaceId);
    }

    if (
      nextStatus !== CarStatus.Sold &&
      (targetMarketplaceId !== car.marketplaceId || previousStatus === CarStatus.Sold)
    ) {
      await this.ensureMarketplaceCarLimit(targetMarketplaceId, car.id);
    }

    Object.assign(car, {
      ...updateCarDto,
      aggregateAssessments: updateCarDto.aggregateAssessments
        ? this.normalizeAggregateAssessments(updateCarDto.aggregateAssessments)
        : car.aggregateAssessments,
    });

    if (updateCarDto.status === CarStatus.Sold && previousStatus !== CarStatus.Sold) {
      car.soldById = user.id;
      car.soldAt = new Date();
    }

    if (updateCarDto.status && updateCarDto.status !== CarStatus.Sold) {
      car.soldById = null;
      car.soldAt = null;
    }

    await this.carsRepository.save(car);

    return this.findOne(user, car.id);
  }

  private async ensureMarketplaceCarLimit(marketplaceId: string, ignoredCarId?: string): Promise<void> {
    const marketplace = await this.marketplacesService.findOneById(marketplaceId);
    const where: FindOptionsWhere<Car> = {
      marketplaceId,
      status: CarStatus.Available,
    };

    if (ignoredCarId) {
      where.id = Not(ignoredCarId);
    }

    const carsCount = await this.carsRepository.count({
      where,
    });

    if (carsCount >= marketplace.carLimit) {
      throw new ConflictException('Marketplace car limit reached.');
    }
  }

  private normalizeAggregateAssessments(
    assessments: CarAggregateAssessmentDto[] = [],
  ): CarAggregateAssessment[] {
    const assessmentsByAggregate = new Map(
      assessments.map((assessment) => [assessment.aggregate, assessment]),
    );

    return CAR_AGGREGATES.map((aggregate) => {
      const assessment = assessmentsByAggregate.get(aggregate);

      return {
        aggregate,
        rating: assessment?.rating ?? 5,
        comment: assessment?.comment?.trim() || null,
      };
    });
  }

  async remove(user: User, carId: string): Promise<void> {
    const car = await this.getCarOrThrow(carId);
    await this.marketplacesService.ensureCanManage(user, car.marketplaceId);

    await this.carsRepository.remove(car);
  }

  async addPhotos(user: User, carId: string, files: UploadedCarPhoto[]): Promise<Car> {
    const car = await this.getCarOrThrow(carId);
    await this.marketplacesService.ensureCanManage(user, car.marketplaceId);

    if (files.length === 0) {
      throw new BadRequestException('Photos are required.');
    }

    const uploadDirectory = this.getCarUploadDirectory(car);
    await fs.mkdir(uploadDirectory, { recursive: true });

    const photos = await Promise.all(files.map(async (file) => {
      this.ensureImageFile(file);

      const processedPhoto = await this.processPhoto(file);
      const fileName = this.createPhotoFileName();
      const relativePath = join(
        'marketplaces',
        car.marketplaceId,
        'cars',
        car.id,
        fileName,
      ).replace(/\\/g, '/');
      const absolutePath = join(this.getUploadsRoot(), relativePath);

      await fs.writeFile(absolutePath, processedPhoto);

      return this.carPhotosRepository.create({
        carId: car.id,
        marketplaceId: car.marketplaceId,
        fileName,
        relativePath,
        url: `/uploads/${relativePath}`,
        mimeType: 'image/jpeg',
        size: processedPhoto.length,
      });
    }));

    await this.carPhotosRepository.save(photos);

    return this.findOne(user, car.id);
  }

  async removePhoto(user: User, carId: string, photoId: string): Promise<Car> {
    const car = await this.getCarOrThrow(carId);
    await this.marketplacesService.ensureCanManage(user, car.marketplaceId);

    const photo = await this.carPhotosRepository.findOne({
      where: {
        id: photoId,
        carId: car.id,
      },
    });

    if (!photo) {
      throw new NotFoundException('Car photo not found.');
    }

    await this.carPhotosRepository.remove(photo);
    await fs.rm(join(this.getUploadsRoot(), photo.relativePath), { force: true });

    return this.findOne(user, car.id);
  }

  private async getCarOrThrow(carId: string): Promise<Car> {
    const car = await this.carsRepository.findOne({
      where: { id: carId },
      relations: {
        marketplace: true,
        buyer: true,
        soldBy: true,
        photos: true,
        expenses: {
          createdBy: true,
        },
      },
      order: {
        photos: {
          createdAt: 'ASC',
        },
        expenses: {
          createdAt: 'DESC',
        },
      },
    });

    if (!car) {
      throw new NotFoundException('Car not found.');
    }

    return car;
  }

  private getUploadsRoot(): string {
    return this.configService.get<string>('UPLOADS_DIR', 'uploads');
  }

  private getCarUploadDirectory(car: Car): string {
    return join(this.getUploadsRoot(), 'marketplaces', car.marketplaceId, 'cars', car.id);
  }

  private createPhotoFileName(): string {
    return `${Date.now()}-${randomBytes(8).toString('hex')}.jpg`;
  }

  private ensureImageFile(file: UploadedCarPhoto): void {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Only image files are allowed.');
    }
  }

  private async processPhoto(file: UploadedCarPhoto): Promise<Buffer> {
    try {
      return await sharp(file.buffer)
        .rotate()
        .resize({
          width: 1280,
          height: 960,
          fit: 'inside',
          fastShrinkOnLoad: true,
          withoutEnlargement: true,
        })
        .jpeg({
          quality: 50,
          progressive: true,
        })
        .toBuffer();
    } catch {
      throw new BadRequestException('Photo could not be processed.');
    }
  }
}

export interface UploadedCarPhoto {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}
