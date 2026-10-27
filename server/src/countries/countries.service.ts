import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Country, Mode } from '../domain/country';
import { NotFoundAppException } from '../common/exceptions/app.exception';

@Injectable()
export class CountriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(mode?: Mode): Promise<Country[]> {
    const rows = await this.prisma.country.findMany({
      where: mode ? { mode } : undefined,
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => new Country(row));
  }

  async getBySlug(slug: string): Promise<Country> {
    const row = await this.prisma.country.findUnique({ where: { slug } });
    if (!row) {
      throw new NotFoundAppException(`страна "${slug}" не найдена`);
    }
    return new Country(row);
  }

  /** Возвращает только найденные страны (без ошибки на отсутствующие) - для RAG/сервисов. */
  async getMany(slugs: string[]): Promise<Country[]> {
    const rows = await this.prisma.country.findMany({
      where: { slug: { in: slugs } },
    });
    return rows.map((row) => new Country(row));
  }
}
