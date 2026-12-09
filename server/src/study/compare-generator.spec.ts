import { buildCompareSummary } from './compare-generator';
import { Country } from '../domain/country';
import { University } from '../domain/university';
import { Scholarship } from '../domain/scholarship';

function makeCountry(overrides: Partial<Country> = {}): Country {
  return new Country({
    slug: 'test',
    name: 'Test',
    region: 'Test',
    mode: 'study',
    heroImage: null,
    summary: '',
    languages: [],
    currency: 'USD',
    avgMonthlyCostUsd: 1000,
    englishFriendly: true,
    isDemoData: true,
    bestSeason: null,
    ...overrides,
  });
}

function makeUniversity(minIelts: number): University {
  return new University({
    id: 'u',
    countrySlug: 'test',
    name: 'U',
    city: 'C',
    englishPrograms: true,
    tuitionUsdPerYear: 0,
    minGpa: 3.0,
    minIelts,
    website: null,
    isDemoData: true,
  });
}

function makeScholarship(name: string, coveragePercent: number): Scholarship {
  return new Scholarship({
    id: name,
    countrySlug: 'test',
    name,
    coveragePercent,
    englishFriendly: true,
    deadline: null,
    description: '',
    isDemoData: true,
  });
}

describe('buildCompareSummary (own compare generator)', () => {
  it('names the country list and the cheapest/priciest countries', () => {
    const cheap = makeCountry({
      slug: 'cheap',
      name: 'Дешёвая',
      avgMonthlyCostUsd: 500,
    });
    const pricey = makeCountry({
      slug: 'pricey',
      name: 'Дорогая',
      avgMonthlyCostUsd: 3000,
    });

    const summary = buildCompareSummary([
      { country: cheap, universities: [], scholarships: [] },
      { country: pricey, universities: [], scholarships: [] },
    ]);

    expect(summary).toContain('Дешёвая');
    expect(summary).toContain('Дорогая');
    expect(summary).toContain('дешевле всего');
  });

  it('declines "страна" correctly for the opening sentence (2 vs 5 countries)', () => {
    const two = buildCompareSummary([
      {
        country: makeCountry({ slug: 'a', name: 'A' }),
        universities: [],
        scholarships: [],
      },
      {
        country: makeCountry({ slug: 'b', name: 'B' }),
        universities: [],
        scholarships: [],
      },
    ]);
    expect(two).toContain('2 страны:');

    const five = buildCompareSummary(
      ['a', 'b', 'c', 'd', 'e'].map((slug) => ({
        country: makeCountry({ slug, name: slug.toUpperCase() }),
        universities: [],
        scholarships: [],
      })),
    );
    expect(five).toContain('5 стран:');
  });

  it('notes comparable costs instead of cheapest/priciest when they are equal', () => {
    const a = makeCountry({ slug: 'a', name: 'A', avgMonthlyCostUsd: 1000 });
    const b = makeCountry({ slug: 'b', name: 'B', avgMonthlyCostUsd: 1000 });

    const summary = buildCompareSummary([
      { country: a, universities: [], scholarships: [] },
      { country: b, universities: [], scholarships: [] },
    ]);

    expect(summary).toContain('сопоставимы');
  });

  it('names the country with the lowest average IELTS requirement', () => {
    const easy = makeCountry({ slug: 'easy', name: 'Простая' });
    const hard = makeCountry({ slug: 'hard', name: 'Сложная' });

    const summary = buildCompareSummary([
      { country: easy, universities: [makeUniversity(5.5)], scholarships: [] },
      { country: hard, universities: [makeUniversity(7.5)], scholarships: [] },
    ]);

    expect(summary).toContain('Простая');
  });

  it('calls out the best scholarship across all compared countries', () => {
    const a = makeCountry({ slug: 'a', name: 'A' });
    const b = makeCountry({ slug: 'b', name: 'B' });

    const summary = buildCompareSummary([
      {
        country: a,
        universities: [],
        scholarships: [makeScholarship('Малая', 20)],
      },
      {
        country: b,
        universities: [],
        scholarships: [makeScholarship('Большая', 90)],
      },
    ]);

    expect(summary).toContain('Большая');
    expect(summary).toContain('90%');
  });

  it('mentions English-friendly countries only when not all of them are', () => {
    const friendly = makeCountry({
      slug: 'f',
      name: 'Англоязычная',
      englishFriendly: true,
    });
    const notFriendly = makeCountry({
      slug: 'n',
      name: 'Местный язык',
      englishFriendly: false,
    });

    const mixed = buildCompareSummary([
      { country: friendly, universities: [], scholarships: [] },
      { country: notFriendly, universities: [], scholarships: [] },
    ]);
    expect(mixed).toContain('Англоязычная');

    const allFriendly = buildCompareSummary([
      { country: friendly, universities: [], scholarships: [] },
      {
        country: makeCountry({
          slug: 'f2',
          name: 'Вторая',
          englishFriendly: true,
        }),
        universities: [],
        scholarships: [],
      },
    ]);
    expect(allFriendly).not.toContain('легче учиться в');
  });
});
