import { ChanceService } from './chance.service';
import { ratio } from '../common/ratio';
import { CountriesService } from '../countries/countries.service';
import { UniversitiesService } from '../universities/universities.service';
import { Country } from '../domain/country';
import { University } from '../domain/university';
import { StudentProfile } from '../domain/student-profile';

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

function makeUniversity(
  minGpa: number,
  minIelts: number,
  countrySlug = 'test',
): University {
  return new University({
    id: 'u1',
    countrySlug,
    name: 'U',
    city: 'C',
    englishPrograms: true,
    tuitionUsdPerYear: 0,
    minGpa,
    minIelts,
    website: null,
    isDemoData: true,
  });
}

function profile(
  gpa: number,
  ielts: number,
  budgetUsd: number,
): StudentProfile {
  return Object.assign(new StudentProfile(), {
    gpa,
    ielts,
    budgetUsd,
    field: 'CS',
  });
}

describe('ratio()', () => {
  it('caps at 1 even when actual exceeds required', () => {
    expect(ratio(4.0, 3.0)).toBe(1);
  });

  it('returns 1 when required is zero or negative (no requirement)', () => {
    expect(ratio(0, 0)).toBe(1);
    expect(ratio(5, -1)).toBe(1);
  });

  it('is a plain proportion otherwise', () => {
    expect(ratio(1.8, 3.6)).toBeCloseTo(0.5);
  });
});

describe('ChanceService', () => {
  function build(
    countries: Country[],
    universitiesByCountry: Record<string, University[]>,
  ) {
    const countriesService = {
      list: jest.fn().mockResolvedValue(countries),
    } as unknown as CountriesService;
    const universitiesService = {
      listByCountrySlug: jest.fn((slug: string) =>
        Promise.resolve(universitiesByCountry[slug] ?? []),
      ),
    } as unknown as UniversitiesService;
    return new ChanceService(countriesService, universitiesService);
  }

  it('gives a low chance when the profile is far below requirements', async () => {
    const country = makeCountry({
      slug: 'hard',
      name: 'Hard',
      avgMonthlyCostUsd: 3000,
    });
    const service = build([country], {
      hard: [makeUniversity(3.9, 7.5, 'hard')],
    });

    const [result] = await service.chancesForStudyCountries(
      profile(1.0, 2.0, 50),
    );

    expect(result.level).toBe('low');
    expect(result.percent).toBeLessThan(40);
    expect(result.improveTips).toContain('Подтянуть GPA');
    expect(result.improveTips).toContain('Подтянуть IELTS');
    expect(result.improveTips).toContain(
      'Увеличить бюджет или найти стипендию',
    );
  });

  it('gives a medium chance when the profile partially meets requirements', async () => {
    const country = makeCountry({
      slug: 'mid',
      name: 'Mid',
      avgMonthlyCostUsd: 1000,
    });
    const service = build([country], {
      mid: [makeUniversity(4.0, 9.0, 'mid')],
    });

    const [result] = await service.chancesForStudyCountries(
      profile(2.5, 5.0, 300),
    );

    expect(result.level).toBe('medium');
    expect(result.percent).toBeGreaterThanOrEqual(40);
    expect(result.percent).toBeLessThan(70);
  });

  it('gives a high chance and the "strong profile" tip when every factor is met', async () => {
    const country = makeCountry({
      slug: 'easy',
      name: 'Easy',
      avgMonthlyCostUsd: 500,
    });
    const service = build([country], {
      easy: [makeUniversity(3.0, 6.0, 'easy')],
    });

    const [result] = await service.chancesForStudyCountries(
      profile(4.0, 9.0, 5000),
    );

    expect(result.level).toBe('high');
    expect(result.percent).toBe(100);
    expect(result.improveTips).toEqual([
      'Профиль сильный, можно подавать документы',
    ]);
  });

  it('falls back to neutral 3.0/6.0 requirements when a country has no universities yet', async () => {
    const country = makeCountry({
      slug: 'empty',
      name: 'Empty',
      avgMonthlyCostUsd: 1000,
    });
    const service = build([country], {});

    const [result] = await service.chancesForStudyCountries(
      profile(3.0, 6.0, 1000),
    );

    expect(result.percent).toBe(100);
  });

  it('matches the real USA seed data: GPA 3.6 / IELTS 6.5 / budget 2000 -> 100% high', async () => {
    const usa = makeCountry({
      slug: 'usa',
      name: 'США',
      avgMonthlyCostUsd: 2000,
    });
    const universities = [
      makeUniversity(3.9, 7.0, 'usa'),
      makeUniversity(3.8, 7.0, 'usa'),
      makeUniversity(3.6, 6.5, 'usa'),
      makeUniversity(3.5, 6.5, 'usa'),
      makeUniversity(3.0, 6.0, 'usa'),
      makeUniversity(3.0, 6.0, 'usa'),
    ];
    const service = build([usa], { usa: universities });

    const [result] = await service.chancesForStudyCountries(
      profile(3.6, 6.5, 2000),
    );

    expect(result.countrySlug).toBe('usa');
    expect(result.percent).toBe(100);
    expect(result.level).toBe('high');
  });

  it('sorts results by percent descending', async () => {
    const low = makeCountry({ slug: 'low', avgMonthlyCostUsd: 5000 });
    const high = makeCountry({ slug: 'high', avgMonthlyCostUsd: 100 });
    const service = build([low, high], {
      low: [makeUniversity(3.9, 7.5, 'low')],
      high: [makeUniversity(2.0, 4.0, 'high')],
    });

    const results = await service.chancesForStudyCountries(
      profile(3.5, 6.0, 1000),
    );

    expect(results[0].countrySlug).toBe('high');
    expect(results[1].countrySlug).toBe('low');
  });
});
