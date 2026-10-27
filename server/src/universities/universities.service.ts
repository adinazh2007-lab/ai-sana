import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { University } from '../domain/university';

@Injectable()
export class UniversitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(countrySlug?: string, english?: boolean): Promise<University[]> {
    const rows = await this.prisma.university.findMany({
      where: {
        ...(countrySlug ? { countrySlug } : {}),
        ...(english !== undefined ? { englishPrograms: english } : {}),
      },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => new University(row));
  }

  async listByCountrySlug(countrySlug: string): Promise<University[]> {
    return this.list(countrySlug);
  }
}
