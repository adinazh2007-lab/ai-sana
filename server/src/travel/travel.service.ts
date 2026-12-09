import { Injectable } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service';
import { AttractionsService } from '../attractions/attractions.service';
import {
  buildDestinationDescription,
  buildRouteIdea,
} from './travel-generator';
import { ratio } from '../common/ratio';
import { AiSource } from '../domain/recommendation';
import { TravelRecommendInputDto } from './dto/travel-recommend-input.dto';

const WEIGHT_BUDGET = 0.4;
const WEIGHT_SEASON = 0.3;
const WEIGHT_INTERESTS = 0.3;

export interface TravelRecommendation {
  countrySlug: string;
  countryName: string;
  matchPercent: number;
  bestSeason: string;
  weeklyBudgetUsd: number;
  topAttractions: string[];
  description: string;
  source: AiSource;
}

/** Повторяет server-rust-legacy/src/services/travel_service.rs, но описания строит свой генератор (travel-generator.ts), без внешнего ИИ. */
@Injectable()
export class TravelService {
  constructor(
    private readonly countries: CountriesService,
    private readonly attractions: AttractionsService,
  ) {}

  async recommend(
    input: TravelRecommendInputDto,
  ): Promise<TravelRecommendation[]> {
    const countries = await this.countries.list('travel');

    const scored = await Promise.all(
      countries.map(async (country) => {
        const weeklyBudgetUsd = Math.round(country.avgMonthlyCostUsd / 4);
        const requiredTotal = weeklyBudgetUsd * Math.max(input.days / 7, 1.0);
        const budgetFactor = ratio(input.budgetUsd, requiredTotal);

        let seasonFactor: number;
        if (!country.bestSeason) seasonFactor = 0.6;
        else if (country.bestSeason === input.season) seasonFactor = 1.0;
        else seasonFactor = 0.4;

        let interestFactor = 1.0;
        const countryAttractions = await this.attractions.listByCountrySlug(
          country.slug,
        );
        if (input.interests.length > 0) {
          const categories = new Set(countryAttractions.map((a) => a.category));
          const matched = input.interests.filter((i) =>
            categories.has(i as never),
          ).length;
          interestFactor = matched / input.interests.length;
        }

        const score =
          WEIGHT_BUDGET * budgetFactor +
          WEIGHT_SEASON * seasonFactor +
          WEIGHT_INTERESTS * interestFactor;
        const matchPercent = Math.min(
          Math.max(Math.round(score * 100), 0),
          100,
        );

        return {
          country,
          weeklyBudgetUsd,
          matchPercent,
          topAttractions: countryAttractions.slice(0, 4).map((a) => a.name),
        };
      }),
    );

    const top3 = scored
      .sort((a, b) => b.matchPercent - a.matchPercent)
      .slice(0, 3);

    const source: AiSource = 'ai';
    return top3.map((d) => ({
      countrySlug: d.country.slug,
      countryName: d.country.name,
      matchPercent: d.matchPercent,
      bestSeason: d.country.bestSeason ?? '',
      weeklyBudgetUsd: d.weeklyBudgetUsd,
      topAttractions: d.topAttractions,
      description: buildDestinationDescription({
        countryName: d.country.name,
        matchPercent: d.matchPercent,
        weeklyBudgetUsd: d.weeklyBudgetUsd,
        topAttractions: d.topAttractions,
      }),
      source,
    }));
  }

  async routeIdea(
    countrySlug: string,
  ): Promise<{ routeIdea: string; source: AiSource }> {
    const country = await this.countries.getBySlug(countrySlug);
    const attractions = await this.attractions.listByCountrySlug(countrySlug);

    const routeIdea = buildRouteIdea(country, attractions);
    const source: AiSource = attractions.length > 0 ? 'ai' : 'fallback';

    return { routeIdea, source };
  }
}
