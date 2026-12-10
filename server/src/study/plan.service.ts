import { Injectable } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service';
import { UniversitiesService } from '../universities/universities.service';
import { ScholarshipsService } from '../scholarships/scholarships.service';
import { PrismaService } from '../prisma/prisma.service';
import { buildPlanSteps } from './plan-generator';
import { StudentProfile } from '../domain/student-profile';
import { PlanItem } from '../domain/plan-item';
import { AiSource } from '../domain/recommendation';

export interface PlanResult {
  countrySlug: string;
  items: PlanItem[];
  source: AiSource;
  generatedAt: string;
  isDemoData: boolean;
}

/** Повторяет server-rust-legacy/src/services/plan_service.rs, но план строит свой генератор (plan-generator.ts), без внешнего ИИ. */
@Injectable()
export class PlanService {
  constructor(
    private readonly countries: CountriesService,
    private readonly universities: UniversitiesService,
    private readonly scholarships: ScholarshipsService,
    private readonly prisma: PrismaService,
  ) {}

  async buildPlan(
    countrySlug: string,
    profile: StudentProfile,
  ): Promise<PlanResult> {
    const country = await this.countries.getBySlug(countrySlug);
    const [unis, scholars, visa] = await Promise.all([
      this.universities.listByCountrySlug(countrySlug),
      this.scholarships.listByCountrySlug(countrySlug),
      this.prisma.visaInfo.findUnique({ where: { countrySlug } }),
    ]);

    const steps = buildPlanSteps(
      profile,
      country,
      unis,
      scholars,
      visa ? { applyMonthsBefore: visa.applyMonthsBefore } : null,
    );
    const items = steps.map((step) =>
      PlanItem.create(
        step.stage,
        step.title,
        step.description,
        step.monthFrom,
        step.monthTo,
      ),
    );

    return {
      countrySlug,
      items,
      source: 'ai',
      generatedAt: new Date().toISOString(),
      isDemoData: country.isDemoData,
    };
  }
}
