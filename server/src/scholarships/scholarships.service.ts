import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Scholarship } from '../domain/scholarship';

@Injectable()
export class ScholarshipsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(countrySlug?: string, english?: boolean): Promise<Scholarship[]> {
    const rows = await this.prisma.scholarship.findMany({
      where: {
        ...(countrySlug ? { countrySlug } : {}),
        ...(english !== undefined ? { englishFriendly: english } : {}),
      },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => new Scholarship(row));
  }

  async listByCountrySlug(countrySlug: string): Promise<Scholarship[]> {
    return this.list(countrySlug);
  }
}
