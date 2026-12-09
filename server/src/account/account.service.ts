import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SaveRequestDto } from './dto/save-request.dto';
import { RecordHistoryDto } from './dto/record-history.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { NotFoundAppException } from '../common/exceptions/app.exception';

export interface ProfileDto {
  userId: string;
  email: string;
  name: string | null;
  gpa: number | null;
  ielts: number | null;
  monthlyBudget: number | null;
  targetField: string | null;
  createdAt: Date;
}

export interface SavedItemDto {
  id: string;
  userId: string;
  itemType: string;
  itemRef: string;
  createdAt: Date;
}

export interface SearchHistoryEntryDto {
  id: string;
  userId: string | null;
  queryType: string;
  queryPayload: unknown;
  createdAt: Date;
}

/** Повторяет server-rust-legacy/src/handlers/account.rs + repositories/*_repo.rs. */
@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<ProfileDto> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundAppException('пользователь не найден');
    }
    return this.toProfileDto(user);
  }

  async updateProfile(userId: string, dto: UpdateMeDto): Promise<ProfileDto> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name,
        gpa: dto.gpa,
        ielts: dto.ielts,
        monthlyBudget: dto.monthlyBudget,
        targetField: dto.targetField,
      },
    });
    return this.toProfileDto(user);
  }

  private toProfileDto(user: {
    id: string;
    email: string;
    name: string | null;
    gpa: number | null;
    ielts: number | null;
    monthlyBudget: number | null;
    targetField: string | null;
    createdAt: Date;
  }): ProfileDto {
    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      gpa: user.gpa,
      ielts: user.ielts,
      monthlyBudget: user.monthlyBudget,
      targetField: user.targetField,
      createdAt: user.createdAt,
    };
  }

  async listSaved(userId: string): Promise<SavedItemDto[]> {
    return this.prisma.savedItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Upsert: повторное сохранение того же элемента не обновляет createdAt. */
  async addSaved(userId: string, dto: SaveRequestDto): Promise<SavedItemDto> {
    return this.prisma.savedItem.upsert({
      where: {
        userId_itemType_itemRef: {
          userId,
          itemType: dto.itemType,
          itemRef: dto.itemRef,
        },
      },
      create: { userId, itemType: dto.itemType, itemRef: dto.itemRef },
      update: {},
    });
  }

  /** Безусловное удаление - 204 даже если элемента не было. */
  async removeSaved(
    userId: string,
    itemType: string,
    itemRef: string,
  ): Promise<void> {
    await this.prisma.savedItem.deleteMany({
      where: { userId, itemType, itemRef },
    });
  }

  async listHistory(userId: string): Promise<SearchHistoryEntryDto[]> {
    return this.prisma.searchHistoryEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async recordHistory(userId: string, dto: RecordHistoryDto): Promise<void> {
    await this.prisma.searchHistoryEntry.create({
      data: {
        userId,
        queryType: dto.queryType,
        queryPayload: dto.queryPayload as object,
      },
    });
  }

  /** Id пунктов плана, отмеченных как выполненные. */
  async listDonePlanItems(userId: string): Promise<string[]> {
    const rows = await this.prisma.planProgress.findMany({
      where: { userId, done: true },
      select: { planItemId: true },
    });
    return rows.map((r) => r.planItemId);
  }

  async updatePlanProgress(
    userId: string,
    planItemId: string,
    done: boolean,
  ): Promise<void> {
    await this.prisma.planProgress.upsert({
      where: { userId_planItemId: { userId, planItemId } },
      create: { userId, planItemId, done },
      update: { done },
    });
  }
}
