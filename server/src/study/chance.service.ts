import { Injectable } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service';
import { UniversitiesService } from '../universities/universities.service';
import { StudentProfile } from '../domain/student-profile';
import { ChanceResult, chanceLevelFromPercent } from '../domain/recommendation';
import { ratio } from '../common/ratio';
import { CountryStats, predictChance } from './chance-model';

/**
 * Шанс поступления считает собственная обученная нейросеть AI Sana
 * (study/chance-model.ts, веса в study/model/chance-model.weights.ts,
 * обучение в ml/train_chance_model.py). Внешний API и ключ не нужны.
 *
 * Требования страны по GPA/IELTS - среднее по её университетам из БД
 * (не захардкоженные пороги), как и раньше. Подсказки "что подтянуть"
 * остаются правилами: они сравнивают профиль с теми же требованиями.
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
        const tuitionMonth =
          unis.length > 0
            ? average(unis.map((u) => u.tuitionUsdPerYear)) / 12
            : 0;

        const stats: CountryStats = {
          reqGpa: requiredGpa,
          reqIelts: requiredIelts,
          costUsd: country.avgMonthlyCostUsd,
          tuitionMonthUsd: tuitionMonth,
        };
        const probability = predictChance(
          profile.gpa,
          profile.ielts,
          profile.budgetUsd,
          stats,
        );
        const percent = Math.min(
          Math.max(Math.round(probability * 100), 0),
          100,
        );

        const gpaFactor = ratio(profile.gpa, requiredGpa);
        const ieltsFactor = ratio(profile.ielts, requiredIelts);
        const budgetFactor = ratio(
          profile.budgetUsd,
          country.avgMonthlyCostUsd,
        );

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
