import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UniversitiesService } from '../universities/universities.service';
import { ScholarshipsService } from '../scholarships/scholarships.service';
import {
  DocumentCategory,
  DocumentTemplate,
} from '../domain/document-template';
import { CountryDocument } from '../domain/country-document';
import { buildDocumentChecklist, ChecklistItem } from './checklist-generator';
import { ChecklistQueryDto } from './dto/checklist-query.dto';
import { anyDemo } from '../domain/demo-flagged';

export interface ChecklistResult {
  countrySlug: string;
  items: ChecklistItem[];
  isDemoData: boolean;
}

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly universities: UniversitiesService,
    private readonly scholarships: ScholarshipsService,
  ) {}

  async checklist(query: ChecklistQueryDto): Promise<ChecklistResult> {
    const countrySlug = query.country;

    const [linkRows, visa, scholars, unis] = await Promise.all([
      this.prisma.countryDocument.findMany({
        where: { countrySlug },
        include: { document: true },
      }),
      this.prisma.visaInfo.findUnique({ where: { countrySlug } }),
      this.scholarships.listByCountrySlug(countrySlug),
      this.universities.listByCountrySlug(countrySlug),
    ]);

    const countryDocuments = linkRows.map((l) => ({
      link: new CountryDocument(l),
      document: new DocumentTemplate({
        ...l.document,
        category: l.document.category as DocumentCategory,
      }),
    }));

    const items = buildDocumentChecklist({
      countryDocuments,
      scholarships: scholars,
      universities: unis,
      applyMonthsBefore: visa?.applyMonthsBefore,
      ielts: query.ielts,
      targetField: query.targetField,
    });

    return {
      countrySlug,
      items,
      isDemoData: anyDemo([{ isDemoData: visa?.isDemoData ?? true }, ...unis]),
    };
  }
}
