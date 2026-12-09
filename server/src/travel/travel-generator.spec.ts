import {
  buildDestinationDescription,
  buildRouteIdea,
} from './travel-generator';
import { Country } from '../domain/country';
import { Attraction, AttractionCategory } from '../domain/attraction';

function makeCountry(overrides: Partial<Country> = {}): Country {
  return new Country({
    slug: 'test',
    name: 'Тестландия',
    region: 'Test',
    mode: 'travel',
    heroImage: null,
    summary: '',
    languages: [],
    currency: 'USD',
    avgMonthlyCostUsd: 500,
    englishFriendly: true,
    isDemoData: true,
    bestSeason: null,
    ...overrides,
  });
}

function makeAttraction(
  name: string,
  category: AttractionCategory,
): Attraction {
  return new Attraction({
    id: name,
    countrySlug: 'test',
    name,
    category,
    description: '',
    isDemoData: true,
  });
}

describe('buildDestinationDescription (own travel generator)', () => {
  it('picks the "excellent match" phrase for a high score', () => {
    const text = buildDestinationDescription({
      countryName: 'Грузия',
      matchPercent: 90,
      weeklyBudgetUsd: 200,
      topAttractions: ['Тбилиси'],
    });
    expect(text).toContain('отличное совпадение');
    expect(text).toContain('Тбилиси');
    expect(text).toContain('200 USD');
  });

  it('picks the "with caveats" phrase for a low score', () => {
    const text = buildDestinationDescription({
      countryName: 'Египет',
      matchPercent: 20,
      weeklyBudgetUsd: 150,
      topAttractions: [],
    });
    expect(text).toContain('с оговорками');
    expect(text).not.toContain('Стоит увидеть');
  });
});

describe('buildRouteIdea (own travel generator)', () => {
  it('reports no data when there are no attractions', () => {
    const text = buildRouteIdea(makeCountry({ name: 'Пустая' }), []);
    expect(text).toContain('пока нет данных');
    expect(text).toContain('Пустая');
  });

  it('groups attractions by category into one day each, pluralising "день" correctly', () => {
    const country = makeCountry({ name: 'Грузия' });
    const attractions = [
      makeAttraction('Крепость', 'history'),
      makeAttraction('Гора', 'nature'),
    ];
    const text = buildRouteIdea(country, attractions);

    expect(text).toContain('2 дня');
    expect(text).toContain('история');
    expect(text).toContain('природа');
    expect(text).toContain('Крепость');
    expect(text).toContain('Гора');
  });

  it('uses "день" (singular) for a single category', () => {
    const country = makeCountry();
    const text = buildRouteIdea(country, [makeAttraction('Пляж', 'nature')]);
    expect(text).toContain('1 день');
  });
});
