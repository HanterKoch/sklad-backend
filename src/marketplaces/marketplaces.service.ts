import { randomBytes } from 'crypto';

import {
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';

import { Car, CarStatus } from '../cars/entities/car.entity';
import { User } from '../users/entities/user.entity';
import {
  CreateMarketplaceInvitationDto,
  InvitableMarketplaceRole,
} from './dto/create-marketplace-invitation.dto';
import { CreateMarketplaceDto } from './dto/create-marketplace.dto';
import { MarketplaceInvitationLinkDto } from './dto/marketplace-invitation-link.dto';
import { UpdateMarketplaceDto } from './dto/update-marketplace.dto';
import {
  MarketplaceInvitation,
  MarketplaceInvitationStatus,
} from './entities/marketplace-invitation.entity';
import { MarketplaceMember, MarketplaceMemberRole } from './entities/marketplace-member.entity';
import { Marketplace } from './entities/marketplace.entity';
import {
  MarketplaceMonthlyStatsDto,
  MarketplaceMonthlyStatsItemDto,
} from './dto/marketplace-monthly-stats.dto';

@Injectable()
export class MarketplacesService {
  constructor(
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
    @InjectRepository(Marketplace)
    private readonly marketplacesRepository: Repository<Marketplace>,
    @InjectRepository(MarketplaceMember)
    private readonly membersRepository: Repository<MarketplaceMember>,
    @InjectRepository(MarketplaceInvitation)
    private readonly invitationsRepository: Repository<MarketplaceInvitation>,
    @InjectRepository(Car)
    private readonly carsRepository: Repository<Car>,
  ) {}

  async create(user: User, createMarketplaceDto: CreateMarketplaceDto): Promise<Marketplace> {
    return this.dataSource.transaction(async (manager) => {
      const marketplace = manager.create(Marketplace, {
        ...createMarketplaceDto,
        description: createMarketplaceDto.description ?? null,
        city: createMarketplaceDto.city ?? null,
        address: createMarketplaceDto.address ?? null,
        phone: createMarketplaceDto.phone ?? null,
        ownerId: user.id,
        isActive: true,
        carLimit: createMarketplaceDto.carLimit ?? 100,
        placeRentPrice: createMarketplaceDto.placeRentPrice ?? 0,
      });
      const savedMarketplace = await manager.save(marketplace);

      const ownerMember = manager.create(MarketplaceMember, {
        marketplaceId: savedMarketplace.id,
        userId: user.id,
        role: MarketplaceMemberRole.Owner,
      });
      await manager.save(ownerMember);

      return savedMarketplace;
    });
  }

  async findMine(user: User): Promise<Marketplace[]> {
    const memberships = await this.membersRepository.find({
      where: { userId: user.id },
      relations: {
        marketplace: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return memberships.map((membership) => membership.marketplace);
  }

  async findOne(user: User, marketplaceId: string): Promise<Marketplace> {
    await this.ensureMember(user, marketplaceId);

    return this.getMarketplaceOrThrow(marketplaceId);
  }

  async findOneById(marketplaceId: string): Promise<Marketplace> {
    return this.getMarketplaceOrThrow(marketplaceId);
  }

  async getMonthlyStats(user: User): Promise<MarketplaceMonthlyStatsDto> {
    const marketplaces = await this.findMine(user);
    const marketplaceIds = marketplaces.map((marketplace) => marketplace.id);

    if (marketplaceIds.length === 0) {
      return {
        totalBoughtCars: 0,
        totalSoldCars: 0,
        marketplaces: [],
      };
    }

    const marketplacesById = new Map(
      marketplaces.map((marketplace) => [marketplace.id, marketplace]),
    );
    const cars = await this.carsRepository.find({
      where: { marketplaceId: In(marketplaceIds) },
      relations: {
        marketplace: true,
        expenses: true,
      },
    });
    const statsByKey = new Map<string, MarketplaceMonthlyStatsItemDto>();

    cars.forEach((car) => {
      this.getOrCreateMonthlyStats(statsByKey, marketplacesById, car, this.toMonthKey(car.createdAt))
        .boughtCars += 1;

      if (car.status !== CarStatus.Sold || !car.soldAt) {
        return;
      }

      const soldMonth = this.toMonthKey(car.soldAt);
      const monthlyStats = this.getOrCreateMonthlyStats(
        statsByKey,
        marketplacesById,
        car,
        soldMonth,
      );
      const expensesAmount = this.calculateExpensesAmount(car);

      monthlyStats.soldCars += 1;
      monthlyStats.salesAmount += car.price;
      monthlyStats.purchaseAmount += car.purchasePrice;
      monthlyStats.expensesAmount += expensesAmount;
      monthlyStats.profit += car.price - car.purchasePrice - expensesAmount;
    });

    statsByKey.forEach((stats) => {
      const marketplace = marketplacesById.get(stats.marketplaceId);
      const rentAmount = this.calculateMarketplaceMonthlyRentAmount(marketplace);

      stats.rentAmount = rentAmount;
      stats.profit -= rentAmount;
    });

    return {
      totalBoughtCars: cars.filter((car) => car.buyerId === user.id).length,
      totalSoldCars: cars.filter((car) => car.soldById === user.id).length,
      marketplaces: [...statsByKey.values()].sort((left, right) => {
        if (left.month !== right.month) {
          return right.month.localeCompare(left.month);
        }

        return left.marketplaceName.localeCompare(right.marketplaceName);
      }),
    };
  }

  async update(
    user: User,
    marketplaceId: string,
    updateMarketplaceDto: UpdateMarketplaceDto,
  ): Promise<Marketplace> {
    await this.ensureCanManage(user, marketplaceId);
    const marketplace = await this.getMarketplaceOrThrow(marketplaceId);

    Object.assign(marketplace, {
      ...updateMarketplaceDto,
      description: updateMarketplaceDto.description ?? marketplace.description,
      city: updateMarketplaceDto.city ?? marketplace.city,
      address: updateMarketplaceDto.address ?? marketplace.address,
      phone: updateMarketplaceDto.phone ?? marketplace.phone,
    });

    return this.marketplacesRepository.save(marketplace);
  }

  async remove(user: User, marketplaceId: string): Promise<void> {
    await this.ensureOwner(user, marketplaceId);
    const marketplace = await this.getMarketplaceOrThrow(marketplaceId);

    await this.marketplacesRepository.remove(marketplace);
  }

  async createInvitation(
    user: User,
    marketplaceId: string,
    createInvitationDto: CreateMarketplaceInvitationDto,
  ): Promise<MarketplaceInvitationLinkDto> {
    await this.ensureCanManage(user, marketplaceId);
    await this.getMarketplaceOrThrow(marketplaceId);

    const invitation = this.invitationsRepository.create({
      marketplaceId,
      inviterId: user.id,
      role: this.toMarketplaceMemberRole(createInvitationDto.role),
      token: this.createInvitationToken(),
      status: MarketplaceInvitationStatus.Pending,
      expiresAt: this.createInvitationExpirationDate(),
    });
    const savedInvitation = await this.invitationsRepository.save(invitation);

    return {
      invitation: savedInvitation,
      inviteUrl: this.createInviteUrl(savedInvitation.token),
    };
  }

  async findInvitationByToken(user: User, token: string): Promise<MarketplaceInvitation> {
    const invitation = await this.getInvitationByTokenOrThrow(token);
    this.ensureInvitationCanBeResponded(invitation);
    await this.ensureUserIsNotMember(user, invitation.marketplaceId);

    return invitation;
  }

  async acceptInvitation(user: User, token: string): Promise<MarketplaceMember> {
    const invitation = await this.getInvitationByTokenOrThrow(token);
    this.ensureInvitationCanBeResponded(invitation);
    await this.ensureUserIsNotMember(user, invitation.marketplaceId);

    return this.dataSource.transaction(async (manager) => {
      const member = manager.create(MarketplaceMember, {
        marketplaceId: invitation.marketplaceId,
        userId: user.id,
        role: invitation.role,
      });
      const savedMember = await manager.save(member);

      invitation.status = MarketplaceInvitationStatus.Accepted;
      invitation.respondedById = user.id;
      invitation.respondedAt = new Date();
      await manager.save(invitation);

      return savedMember;
    });
  }

  async declineInvitation(user: User, token: string): Promise<MarketplaceInvitation> {
    const invitation = await this.getInvitationByTokenOrThrow(token);
    this.ensureInvitationCanBeResponded(invitation);

    invitation.status = MarketplaceInvitationStatus.Declined;
    invitation.respondedById = user.id;
    invitation.respondedAt = new Date();

    return this.invitationsRepository.save(invitation);
  }

  private async getMarketplaceOrThrow(marketplaceId: string): Promise<Marketplace> {
    const marketplace = await this.marketplacesRepository.findOne({
      where: { id: marketplaceId },
    });

    if (!marketplace) {
      throw new NotFoundException('Marketplace not found.');
    }

    return marketplace;
  }

  private getOrCreateMonthlyStats(
    statsByKey: Map<string, MarketplaceMonthlyStatsItemDto>,
    marketplacesById: Map<string, Marketplace>,
    car: Car,
    month: string,
  ): MarketplaceMonthlyStatsItemDto {
    const key = `${car.marketplaceId}:${month}`;
    const existingStats = statsByKey.get(key);

    if (existingStats) {
      return existingStats;
    }

    const marketplace = marketplacesById.get(car.marketplaceId);
    const stats: MarketplaceMonthlyStatsItemDto = {
      marketplaceId: car.marketplaceId,
      marketplaceName: marketplace?.name ?? car.marketplace?.name ?? 'Marketplace',
      month,
      boughtCars: 0,
      soldCars: 0,
      salesAmount: 0,
      purchaseAmount: 0,
      rentAmount: 0,
      expensesAmount: 0,
      profit: 0,
    };

    statsByKey.set(key, stats);

    return stats;
  }

  private calculateMarketplaceMonthlyRentAmount(marketplace: Marketplace | undefined): number {
    if (!marketplace || marketplace.placeRentPrice <= 0 || marketplace.carLimit <= 0) {
      return 0;
    }

    return marketplace.placeRentPrice * marketplace.carLimit;
  }

  private calculateExpensesAmount(car: Car): number {
    return (car.expenses ?? []).reduce((total, expense) => total + expense.price, 0);
  }

  private toMonthKey(date: Date): string {
    return date.toISOString().slice(0, 7);
  }

  async ensureMember(user: User, marketplaceId: string): Promise<MarketplaceMember> {
    const member = await this.membersRepository.findOne({
      where: {
        marketplaceId,
        userId: user.id,
      },
    });

    if (!member) {
      throw new ForbiddenException('Marketplace access denied.');
    }

    return member;
  }

  async ensureCanManage(user: User, marketplaceId: string): Promise<MarketplaceMember> {
    const member = await this.ensureMember(user, marketplaceId);

    if (![MarketplaceMemberRole.Owner, MarketplaceMemberRole.Admin].includes(member.role)) {
      throw new ForbiddenException('Marketplace management access denied.');
    }

    return member;
  }

  private async ensureOwner(user: User, marketplaceId: string): Promise<MarketplaceMember> {
    const member = await this.ensureMember(user, marketplaceId);

    if (member.role !== MarketplaceMemberRole.Owner) {
      throw new ForbiddenException('Only marketplace owner can perform this action.');
    }

    return member;
  }

  private async ensureUserIsNotMember(user: User, marketplaceId: string): Promise<void> {
    const member = await this.membersRepository.findOne({
      where: {
        marketplaceId,
        userId: user.id,
      },
    });

    if (member) {
      throw new ConflictException('User is already a marketplace member.');
    }
  }

  private async getInvitationByTokenOrThrow(token: string): Promise<MarketplaceInvitation> {
    const invitation = await this.invitationsRepository.findOne({
      where: { token },
      relations: {
        marketplace: true,
      },
    });

    if (!invitation) {
      throw new NotFoundException('Marketplace invitation not found.');
    }

    return invitation;
  }

  private ensureInvitationCanBeResponded(invitation: MarketplaceInvitation): void {
    if (invitation.status !== MarketplaceInvitationStatus.Pending) {
      throw new ConflictException('Marketplace invitation is already responded.');
    }

    if (invitation.expiresAt.getTime() < Date.now()) {
      invitation.status = MarketplaceInvitationStatus.Expired;
      void this.invitationsRepository.save(invitation);
      throw new GoneException('Marketplace invitation is expired.');
    }
  }

  private createInvitationToken(): string {
    return randomBytes(32).toString('hex');
  }

  private createInvitationExpirationDate(): Date {
    const hours = Number(
      this.configService.get<string>('MARKETPLACE_INVITE_EXPIRES_IN_HOURS', '168'),
    );

    return new Date(Date.now() + hours * 60 * 60 * 1000);
  }

  private toMarketplaceMemberRole(role: InvitableMarketplaceRole): MarketplaceMemberRole {
    if (role === InvitableMarketplaceRole.Admin) {
      return MarketplaceMemberRole.Admin;
    }

    return MarketplaceMemberRole.Manager;
  }

  private createInviteUrl(token: string): string | null {
    const baseUrl = this.configService.get<string>('MINI_APP_URL');

    if (!baseUrl) {
      return null;
    }

    const inviteUrl = new URL(baseUrl);
    inviteUrl.searchParams.set('inviteToken', token);

    return inviteUrl.toString();
  }
}
