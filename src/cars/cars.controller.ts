import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../users/entities/user.entity';
import { CarsService, UploadedCarPhoto } from './cars.service';
import { CreateCarExpenseDto } from './dto/create-car-expense.dto';
import { CreateCarDto } from './dto/create-car.dto';
import { FindCarsQueryDto } from './dto/find-cars-query.dto';
import { UpdateCarDto } from './dto/update-car.dto';
import { Car } from './entities/car.entity';

@ApiTags('cars')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cars')
export class CarsController {
  constructor(private readonly carsService: CarsService) {}

  @Post()
  @ApiCreatedResponse({ type: Car })
  create(@CurrentUser() user: User, @Body() createCarDto: CreateCarDto): Promise<Car> {
    return this.carsService.create(user, createCarDto);
  }

  @Get()
  @ApiOkResponse({ type: Car, isArray: true })
  findMine(@CurrentUser() user: User, @Query() query: FindCarsQueryDto): Promise<Car[]> {
    return this.carsService.findMine(user, query);
  }

  @Get('recent-actions')
  @ApiOkResponse({ type: Car, isArray: true })
  findRecentActions(@CurrentUser() user: User): Promise<Car[]> {
    return this.carsService.findRecentActions(user);
  }

  @Get(':id')
  @ApiOkResponse({ type: Car })
  findOne(@CurrentUser() user: User, @Param('id') id: string): Promise<Car> {
    return this.carsService.findOne(user, id);
  }

  @Post(':id/expenses')
  @ApiCreatedResponse({ type: Car })
  addExpense(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() createCarExpenseDto: CreateCarExpenseDto,
  ): Promise<Car> {
    return this.carsService.addExpense(user, id, createCarExpenseDto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: Car })
  update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() updateCarDto: UpdateCarDto,
  ): Promise<Car> {
    return this.carsService.update(user, id, updateCarDto);
  }

  @Post(':id/photos')
  @UseInterceptors(
    FilesInterceptor('photos', 20, {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        photos: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    },
  })
  @ApiOkResponse({ type: Car })
  addPhotos(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @UploadedFiles() photos: UploadedCarPhoto[] = [],
  ): Promise<Car> {
    return this.carsService.addPhotos(user, id, photos);
  }

  @Delete(':id/photos/:photoId')
  @ApiOkResponse({ type: Car })
  removePhoto(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Param('photoId') photoId: string,
  ): Promise<Car> {
    return this.carsService.removePhoto(user, id, photoId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Car deleted.' })
  remove(@CurrentUser() user: User, @Param('id') id: string): Promise<void> {
    return this.carsService.remove(user, id);
  }
}
