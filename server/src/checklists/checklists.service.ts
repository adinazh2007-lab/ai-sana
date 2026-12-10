import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ValidationAppException } from '../common/exceptions/app.exception';

export type ChecklistType = 'visa' | 'admission';

function assertType(type: string): ChecklistType {
  if (type !== 'visa' && type !== 'admission') {
    throw new ValidationAppException(
      `неизвестный тип чек-листа "${type}" - допустимо "visa" или "admission"`,
    );
  }
  return type;
}

@Injectable()
export class ChecklistsService {
  constructor(private readonly prisma: PrismaService) {}

  async getProgress(
    userId: string,
    type: string,
    countrySlug: string,
  ): Promise<string[]> {
    const checklistType = assertType(type);
    const rows = await this.prisma.checklistProgress.findMany({
      where: { userId, checklistType, countrySlug, done: true },
      select: { itemKey: true },
    });
    return rows.map((r) => r.itemKey);
  }

  async setProgress(
    userId: string,
    type: string,
    countrySlug: string,
    itemKey: string,
    done: boolean,
  ): Promise<void> {
    const checklistType = assertType(type);
    await this.prisma.checklistProgress.upsert({
      where: {
        userId_checklistType_countrySlug_itemKey: {
          userId,
          checklistType,
          countrySlug,
          itemKey,
        },
      },
      create: { userId, checklistType, countrySlug, itemKey, done },
      update: { done },
    });
  }
}
