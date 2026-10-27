import { Inject, Injectable } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service';
import { UniversitiesService } from '../universities/universities.service';
import { ScholarshipsService } from '../scholarships/scholarships.service';
import { RagService } from '../ai/rag.service';
import { LLM_PROVIDER, LlmProvider } from '../ai/llm-provider';
import { completeJson } from '../ai/complete-json';
import { comparePrompt } from '../ai/prompts';
import { Country } from '../domain/country';
import { AiSource } from '../domain/recommendation';
import { anyDemo } from '../domain/demo-flagged';
import {
  NotFoundAppException,
  ValidationAppException,
} from '../common/exceptions/app.exception';

export interface CompareRow {
  label: string;
  values: string[];
}

export interface CompareResult {
  countries: Country[];
  rows: CompareRow[];
  aiSummary: string;
  source: AiSource;
  isDemoData: boolean;
}

/** Повторяет server-rust-legacy/src/services/compare_service.rs. */
@Injectable()
export class CompareService {
  constructor(
    private readonly countries: CountriesService,
    private readonly universities: UniversitiesService,
    private readonly scholarships: ScholarshipsService,
    private readonly rag: RagService,
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider,
  ) {}

  async compare(slugs: string[]): Promise<CompareResult> {
    if (slugs.length < 2) {
      throw new ValidationAppException(
        'выберите хотя бы две страны для сравнения',
      );
    }

    const countries = await this.countries.getMany(slugs);
    if (countries.length !== slugs.length) {
      throw new NotFoundAppException('одна из стран не найдена');
    }
    // Сохраняем порядок, запрошенный клиентом.
    const ordered = slugs.map((slug) =>
      countries.find((c) => c.slug === slug)!,
    );

    const perCountry = await Promise.all(
      ordered.map(async (country) => {
        const [unis, scholars] = await Promise.all([
          this.universities.listByCountrySlug(country.slug),
          this.scholarships.listByCountrySlug(country.slug),
        ]);
        return { country, unis, scholars };
      }),
    );

    const rows: CompareRow[] = [
      { label: 'Регион', values: ordered.map((c) => c.region) },
      {
        label: 'Языки',
        values: ordered.map((c) => c.languagesVec().join(', ')),
      },
      {
        label: 'Средний бюджет в месяц',
        values: ordered.map((c) => `${c.avgMonthlyCostUsd} USD`),
      },
      {
        label: 'Программы на английском',
        values: ordered.map((c) => (c.englishFriendly ? 'Да' : 'Нет')),
      },
      {
        label: 'Средний минимум GPA у вузов',
        values: perCountry.map(({ unis }) =>
          unis.length > 0 ? average(unis.map((u) => u.minGpa)).toFixed(2) : '-',
        ),
      },
      {
        label: 'Средний минимум IELTS у вузов',
        values: perCountry.map(({ unis }) =>
          unis.length > 0
            ? average(unis.map((u) => u.minIelts)).toFixed(1)
            : '-',
        ),
      },
      {
        label: 'Лучшая стипендия',
        values: perCountry.map(({ scholars }) => {
          if (scholars.length === 0) return '-';
          const best = scholars.reduce((a, b) =>
            b.coveragePercent > a.coveragePercent ? b : a,
          );
          return `${best.name} (${best.coveragePercent}%)`;
        }),
      },
    ];

    const fallbackSummary = `Сравнение ${ordered.length} стран: ${ordered
      .map((c) => c.name)
      .join(
        ', ',
      )}. Подробности - в таблице выше, точные условия уточняйте на сайтах университетов.`;

    const rag = await this.rag.factsForStudyCountries(slugs);
    const prompt = comparePrompt(ordered, rag.text);
    const [parsed, source] = await completeJson<{ summary: string }>(
      this.provider,
      prompt.system,
      prompt.user,
      { summary: fallbackSummary },
    );

    return {
      countries: ordered,
      rows,
      aiSummary: parsed.summary,
      source,
      isDemoData: anyDemo(ordered),
    };
  }
}

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}
