import { Country } from '../domain/country';
import { Attraction, AttractionCategory } from '../domain/attraction';

const CATEGORY_LABELS: Record<AttractionCategory, string> = {
  history: 'история',
  nature: 'природа',
  city: 'город',
  food: 'еда',
  culture: 'культура',
};

export interface DestinationDescriptionInput {
  countryName: string;
  matchPercent: number;
  weeklyBudgetUsd: number;
  topAttractions: string[];
}

function matchPhrase(matchPercent: number): string {
  if (matchPercent >= 80) return 'отличное совпадение по бюджету и сезону';
  if (matchPercent >= 55) return 'хорошее совпадение по бюджету и сезону';
  return 'подходит, но с оговорками по бюджету или сезону';
}

/**
 * Собственный генератор описаний направлений: правила по уже посчитанному
 * совпадению и фактам из БД, без обращения к внешнему ИИ. Заменяет LLM-вызов
 * в TravelService.recommend.
 */
export function buildDestinationDescription(
  input: DestinationDescriptionInput,
): string {
  const parts = [
    `${input.countryName} - ${matchPhrase(input.matchPercent)} (${input.matchPercent}%).`,
  ];
  if (input.topAttractions.length > 0) {
    parts.push(
      `Стоит увидеть: ${input.topAttractions.slice(0, 3).join(', ')}.`,
    );
  }
  parts.push(
    `Ориентир по бюджету - около ${input.weeklyBudgetUsd} USD в неделю.`,
  );
  return parts.join(' ');
}

function dayWord(n: number): string {
  if (n === 1) return 'день';
  if (n >= 2 && n <= 4) return 'дня';
  return 'дней';
}

/**
 * Собственный генератор идеи маршрута: группирует достопримечательности по
 * категориям, без обращения к внешнему ИИ. Заменяет LLM-вызов в
 * TravelService.routeIdea.
 */
export function buildRouteIdea(
  country: Country,
  attractions: Attraction[],
): string {
  if (attractions.length === 0) {
    return `${country.name}: пока нет данных о достопримечательностях.`;
  }

  const byCategory = new Map<AttractionCategory, Attraction[]>();
  for (const a of attractions) {
    const list = byCategory.get(a.category) ?? [];
    list.push(a);
    byCategory.set(a.category, list);
  }

  const dayPlans: string[] = [];
  let day = 1;
  for (const [category, items] of byCategory) {
    const names = items
      .slice(0, 2)
      .map((a) => a.name)
      .join(' и ');
    dayPlans.push(`день ${day} - ${CATEGORY_LABELS[category]} (${names})`);
    day += 1;
  }

  return (
    `${country.name}: маршрут на ${dayPlans.length} ${dayWord(dayPlans.length)} - ` +
    `${dayPlans.join('; ')}.`
  );
}
