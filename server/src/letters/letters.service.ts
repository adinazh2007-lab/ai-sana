import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { checkLetter, LetterCheckResult } from './letter-checker';
import { buildLetterSkeleton } from './letter-skeleton';
import { CheckLetterDto } from './dto/check-letter.dto';
import { SkeletonLetterDto } from './dto/skeleton-letter.dto';
import {
  CreateLetterDraftDto,
  UpdateLetterDraftDto,
} from './dto/letter-draft.dto';
import { LetterDraft } from '../domain/letter-draft';
import { NotFoundAppException } from '../common/exceptions/app.exception';

@Injectable()
export class LettersService {
  constructor(private readonly prisma: PrismaService) {}

  check(dto: CheckLetterDto): LetterCheckResult {
    return checkLetter(dto);
  }

  skeleton(dto: SkeletonLetterDto): { text: string } {
    return { text: buildLetterSkeleton(dto) };
  }

  async list(userId: string): Promise<LetterDraft[]> {
    const rows = await this.prisma.letterDraft.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((r) => new LetterDraft(r));
  }

  async get(userId: string, id: string): Promise<LetterDraft> {
    const row = await this.prisma.letterDraft.findFirst({
      where: { id, userId },
    });
    if (!row) {
      throw new NotFoundAppException('черновик письма не найден');
    }
    return new LetterDraft(row);
  }

  async create(
    userId: string,
    dto: CreateLetterDraftDto,
  ): Promise<LetterDraft> {
    const row = await this.prisma.letterDraft.create({
      data: {
        userId,
        title: dto.title,
        targetCountrySlug: dto.targetCountrySlug ?? null,
        targetUniversity: dto.targetUniversity ?? null,
        answers: (dto.answers ?? {}) as object,
        text: dto.text,
      },
    });
    return new LetterDraft(row);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateLetterDraftDto,
  ): Promise<LetterDraft> {
    await this.get(userId, id);
    const row = await this.prisma.letterDraft.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.targetCountrySlug !== undefined
          ? { targetCountrySlug: dto.targetCountrySlug }
          : {}),
        ...(dto.targetUniversity !== undefined
          ? { targetUniversity: dto.targetUniversity }
          : {}),
        ...(dto.answers !== undefined
          ? { answers: dto.answers as object }
          : {}),
        ...(dto.text !== undefined ? { text: dto.text } : {}),
      },
    });
    return new LetterDraft(row);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.get(userId, id);
    await this.prisma.letterDraft.delete({ where: { id } });
  }
}
