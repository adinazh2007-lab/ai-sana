import { Injectable } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service';
import { UniversitiesService } from '../universities/universities.service';
import { ScholarshipsService } from '../scholarships/scholarships.service';
import { Country } from '../domain/country';

export interface RagContext {
  text: string;
  updatedAt: Date;
}

/**
 * Повторяет server-rust-legacy/src/ai/rag.rs: достаёт факты по странам из БД
 * и собирает текстовый блок, который вставляется в промпт перед вызовом LLM.
 */
@Injectable()
export class RagService {
  constructor(
    private readonly countries: CountriesService,
    private readonly universities: UniversitiesService,
    private readonly scholarships: ScholarshipsService,
  ) {}

  async factsForStudyCountries(slugs: string[]): Promise<RagContext> {
    return this.factsForCountries(slugs);
  }

  /** Используется ChatService - контекст по всем странам (учёба и путешествия), без фильтра по slug. */
  async factsForAllCountries(): Promise<RagContext> {
    const all = await this.countries.list();
    return this.factsForCountries(all.map((c) => c.slug));
  }

  private async factsForCountries(slugs: string[]): Promise<RagContext> {
    const countries = await this.countries.getMany(slugs);
    const blocks = await Promise.all(
      countries.map((c) => this.formatCountryBlock(c)),
    );

    return {
      text: blocks.join('\n\n'),
      updatedAt: new Date(),
    };
  }

  private async formatCountryBlock(country: Country): Promise<string> {
    const [unis, scholarships] = await Promise.all([
      this.universities.listByCountrySlug(country.slug),
      this.scholarships.listByCountrySlug(country.slug),
    ]);

    const lines: string[] = [
      `Страна: ${country.name} (${country.region})`,
      country.summary,
      `Языки: ${country.languagesVec().join(', ')}`,
      `Валюта: ${country.currency}, средние расходы в месяц: ${country.avgMonthlyCostUsd} USD`,
    ];

    if (unis.length > 0) {
      lines.push('Университеты:');
      for (const u of unis.slice(0, 5)) {
        lines.push(
          `- ${u.name} (${u.city}): мин. GPA ${u.minGpa.toFixed(1)}, мин. IELTS ${u.minIelts.toFixed(1)}, ` +
            `обучение ${u.tuitionUsdPerYear} USD/год, программы на английском: ${u.englishPrograms ? 'да' : 'нет'}`,
        );
      }
    }

    if (scholarships.length > 0) {
      lines.push('Стипендии:');
      for (const s of scholarships.slice(0, 5)) {
        lines.push(
          `- ${s.name}: покрытие ${s.coveragePercent}%, ${s.description}`,
        );
      }
    }

    return lines.join('\n');
  }
}
