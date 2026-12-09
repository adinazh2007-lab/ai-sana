import { Injectable } from '@nestjs/common';
import { ChanceService } from './chance.service';
import { StudentProfile } from '../domain/student-profile';
import { AiSource, RecommendationReason } from '../domain/recommendation';

function badgeText(percent: number): string {
  if (percent >= 70) return 'высокий';
  if (percent >= 40) return 'средний';
  return 'низкий';
}

/** Повторяет server-rust-legacy/src/services/advisor_service.rs, но причины строит свой генератор по результату ChanceService, без внешнего ИИ. */
@Injectable()
export class AdvisorService {
  constructor(private readonly chances: ChanceService) {}

  async recommendTop3(
    profile: StudentProfile,
  ): Promise<RecommendationReason[]> {
    const ranking = (
      await this.chances.chancesForStudyCountries(profile)
    ).slice(0, 3);

    const generatedAt = new Date().toISOString();
    const source: AiSource = 'ai';
    return ranking.map((r) => ({
      countrySlug: r.countrySlug,
      countryName: r.countryName,
      matchPercent: r.percent,
      reasons: [
        `Нейросеть AI Sana оценивает шанс поступления как ${badgeText(r.percent)} (${r.percent}%)`,
        r.improveTips[0],
        'Проверь требования конкретных университетов на их сайтах',
      ],
      source,
      generatedAt,
    }));
  }
}
