import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Attraction, AttractionCategory } from '../domain/attraction';

@Injectable()
export class AttractionsService {
  constructor(private readonly prisma: PrismaService) {}

  async listByCountrySlug(
    countrySlug: string,
    category?: AttractionCategory,
  ): Promise<Attraction[]> {
    const rows = await this.prisma.attraction.findMany({
      where: {
        countrySlug,
        ...(category ? { category } : {}),
      },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => new Attraction(row));
  }
}
