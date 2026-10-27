import { Inject, Injectable } from '@nestjs/common';
import { ChanceService } from './chance.service';
import { RagService } from '../ai/rag.service';
import { LLM_PROVIDER, LlmProvider } from '../ai/llm-provider';
import { completeJson } from '../ai/complete-json';
import { recommendPrompt } from '../ai/prompts';
import { StudentProfile } from '../domain/student-profile';
import { RecommendationReason } from '../domain/recommendation';

interface RecommendLlmItem {
  countrySlug: string;
  countryName: string;
  matchPercent: number;
  reasons: string[];
}

interface RecommendLlmResponse {
  items: RecommendLlmItem[];
}

function badgeText(percent: number): string {
  if (percent >= 70) return 'высокий';
  if (percent >= 40) return 'средний';
  return 'низкий';
}

/** Повторяет server-rust-legacy/src/services/advisor_service.rs. */
@Injectable()
export class AdvisorService {
  constructor(
    private readonly chances: ChanceService,
    private readonly rag: RagService,
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider,
  ) {}

  async recommendTop3(
    profile: StudentProfile,
  ): Promise<RecommendationReason[]> {
    const ranking = (
      await this.chances.chancesForStudyCountries(profile)
    ).slice(0, 3);
    const slugs = ranking.map((r) => r.countrySlug);

    const fallback: RecommendLlmResponse = {
      items: ranking.map((r) => ({
        countrySlug: r.countrySlug,
        countryName: r.countryName,
        matchPercent: r.percent,
        reasons: [
          `Шансы на поступление оцениваются как ${badgeText(r.percent)} (${r.percent}%)`,
          'Проверь требования конкретных университетов на их сайтах',
          'Уточни условия стипендий у приёмной комиссии',
        ],
      })),
    };

    if (slugs.length === 0) {
      return [];
    }

    const rag = await this.rag.factsForStudyCountries(slugs);
    const prompt = recommendPrompt(profile, rag.text);
    const [parsed, source] = await completeJson<RecommendLlmResponse>(
      this.provider,
      prompt.system,
      prompt.user,
      fallback,
    );

    const generatedAt = new Date().toISOString();
    return ranking.map((r) => {
      const found = parsed.items.find(
        (item) => item.countrySlug === r.countrySlug,
      );
      const fallbackItem = fallback.items.find(
        (item) => item.countrySlug === r.countrySlug,
      );
      return {
        countrySlug: r.countrySlug,
        countryName: r.countryName,
        matchPercent: r.percent,
        reasons: found?.reasons ?? fallbackItem?.reasons ?? [],
        source,
        generatedAt,
      };
    });
  }
}
