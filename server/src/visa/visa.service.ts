import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VisaInfo } from '../domain/visa-info';
import { VisaStep } from '../domain/visa-step';
import {
  DocumentCategory,
  DocumentTemplate,
} from '../domain/document-template';
import { CountryDocument } from '../domain/country-document';
import { NotFoundAppException } from '../common/exceptions/app.exception';
import { anyDemo } from '../domain/demo-flagged';

export interface VisaResult {
  countrySlug: string;
  visa: VisaInfo;
  steps: VisaStep[];
  documents: { document: DocumentTemplate; link: CountryDocument }[];
  isDemoData: boolean;
}

@Injectable()
export class VisaService {
  constructor(private readonly prisma: PrismaService) {}

  async getByCountrySlug(countrySlug: string): Promise<VisaResult> {
    const row = await this.prisma.visaInfo.findUnique({
      where: { countrySlug },
    });
    if (!row) {
      throw new NotFoundAppException(
        `данных по визе для страны "${countrySlug}" пока нет`,
      );
    }

    const [stepRows, linkRows] = await Promise.all([
      this.prisma.visaStep.findMany({
        where: { countrySlug },
        orderBy: { order: 'asc' },
      }),
      this.prisma.countryDocument.findMany({
        where: { countrySlug, document: { category: 'visa' } },
        include: { document: true },
      }),
    ]);

    const visa = new VisaInfo(row);
    const steps = stepRows.map((s) => new VisaStep(s));
    const documents = linkRows.map((l) => ({
      document: new DocumentTemplate({
        ...l.document,
        category: l.document.category as DocumentCategory,
      }),
      link: new CountryDocument(l),
    }));

    return {
      countrySlug,
      visa,
      steps,
      documents,
      isDemoData: anyDemo([visa]),
    };
  }
}
