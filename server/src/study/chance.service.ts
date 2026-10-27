import { Injectable } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service';
import { UniversitiesService } from '../universities/universities.service';
import { StudentProfile } from '../domain/student-profile';
import { ChanceResult, chanceLevelFromPercent } from '../domain/recommendation';
import { ratio } from '../common/ratio';

const WEIGHT_GPA = 0.4;
const WEIGHT_IELTS = 0.35;
const WEIGHT_BUDGET = 0.25;

/**
 * Повторяет server-rust-legacy/src/services/chance_service.rs один в один:
 * требования по GPA/IELTS - это среднее по университетам страны (не
 * захардкоженные пороги), бюджет сравнивается со средней стоимостью жизни
 * в стране. Детерминированно, без обращения к ИИ.
 */
@Injectable()
export class ChanceService {
  constructor(
    private readonly countries: CountriesService,
    private readonly universities: UniversitiesService,
  ) {}

  async chancesForStudyCountries(
    profile: StudentProfile,
  ): Promise<ChanceResult[]> {
    const countries = await this.countries.list('study');

    const results = await Promise.all(
      countries.map(async (country) => {
        const unis = await this.universities.listByCountrySlug(country.slug);

        const requiredGpa =
          unis.length > 0 ? average(unis.map((u) => u.minGpa)) : 3.0;
        const requiredIelts =
          unis.length > 0 ? average(unis.map((u) => u.minIelts)) : 6.0;

        const gpaFactor = ratio(profile.gpa, requiredGpa);
        const ieltsFactor = ratio(profile.ielts, requiredIelts);
        const budgetFactor = ratio(
          profile.budgetUsd,
          country.avgMonthlyCostUsd,
        );

        const score =
          WEIGHT_GPA * gpaFactor +
          WEIGHT_IELTS * ieltsFactor +
          WEIGHT_BUDGET * budgetFactor;
        const percent = Math.min(Math.max(Math.round(score * 100), 0), 100);

        const improveTips: string[] = [];
        if (gpaFactor < 0.8) improveTips.push('Подтянуть GPA');
        if (ieltsFactor < 0.8) improveTips.push('Подтянуть IELTS');
        if (budgetFactor < 0.8)
          improveTips.push('Увеличить бюджет или найти стипендию');
        if (improveTips.length === 0)
          improveTips.push('Профиль сильный, можно подавать документы');

        const result: ChanceResult = {
          countrySlug: country.slug,
          countryName: country.name,
          percent,
          level: chanceLevelFromPercent(percent),
          improveTips,
        };
        return result;
      }),
    );

    return results.sort((a, b) => b.percent - a.percent);
  }
}

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}
