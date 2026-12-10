import { buildPlanSteps } from './plan-generator';
import { Country } from '../domain/country';
import { University } from '../domain/university';
import { Scholarship } from '../domain/scholarship';
import { StudentProfile } from '../domain/student-profile';

function makeCountry(overrides: Partial<Country> = {}): Country {
  return new Country({
    slug: 'test',
    name: 'Тестовая страна',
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
  name: string,
  minGpa: number,
  minIelts: number,
): University {
  return new University({
    id: name,
    countrySlug: 'test',
    name,
    city: 'C',
    englishPrograms: true,
    tuitionUsdPerYear: 0,
    minGpa,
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
    description: 'Описание стипендии.',
    isDemoData: true,
  });
}

function profile(
  gpa: number,
  ielts: number,
  budgetUsd: number,
  field = 'CS',
): StudentProfile {
  return Object.assign(new StudentProfile(), {
    gpa,
    ielts,
    budgetUsd,
    field,
  });
}

describe('buildPlanSteps (own plan generator)', () => {
  it('always returns 8 stages covering the full year (plus a motivation letter step)', () => {
    const country = makeCountry();
    const steps = buildPlanSteps(profile(3.5, 6.5, 1000), country, [], []);

    expect(steps).toHaveLength(8);
    expect(steps.map((s) => s.stage)).toEqual([
      'Язык',
      'Документы',
      'Документы',
      'Экзамены',
      'Подача',
      'Финансы',
      'Виза',
      'Переезд',
    ]);
    expect(
      steps.find((s) => s.title === 'Написать мотивационное письмо'),
    ).toBeDefined();
    expect(steps[0].monthFrom).toBe(1);
    expect(steps[steps.length - 1].monthTo).toBe(12);
  });

  it('adds a portfolio step for a creative/IT target field', () => {
    const country = makeCountry();
    const steps = buildPlanSteps(
      profile(3.5, 6.5, 1000, 'IT и инженерия'),
      country,
      [],
      [],
    );

    expect(steps).toHaveLength(9);
    expect(
      steps.find((s) => s.title === 'Подготовить портфолио'),
    ).toBeDefined();
  });

  it('bases the visa step month on applyMonthsBefore when visa info is known', () => {
    const country = makeCountry();
    const steps = buildPlanSteps(profile(3.5, 6.5, 1000), country, [], [], {
      applyMonthsBefore: 4,
    });

    const visaStep = steps.find((s) => s.stage === 'Виза')!;
    expect(visaStep.monthFrom).toBe(8);
    expect(visaStep.description).toContain('4 мес');
  });

  it('flags a language gap when IELTS is well below the requirement', () => {
    const country = makeCountry();
    const unis = [makeUniversity('U', 3.5, 7.0)];
    const steps = buildPlanSteps(profile(3.5, 5.5, 1000), country, unis, []);

    expect(steps[0].title).toBe('Подготовка к языковому экзамену');
    expect(steps[0].description).toContain('7.0');
  });

  it('switches to maintenance language step when IELTS already meets the requirement', () => {
    const country = makeCountry();
    const unis = [makeUniversity('U', 3.5, 6.0)];
    const steps = buildPlanSteps(profile(3.5, 7.0, 1000), country, unis, []);

    expect(steps[0].title).toBe('Поддержание языкового уровня');
  });

  it('names universities the profile actually meets in the documents/apply steps', () => {
    const country = makeCountry();
    const unis = [
      makeUniversity('Лёгкий университет', 3.0, 5.5),
      makeUniversity('Сложный университет', 3.9, 7.5),
    ];
    const steps = buildPlanSteps(profile(3.2, 6.0, 1000), country, unis, []);

    const documents = steps.find((s) => s.stage === 'Документы')!;
    const apply = steps.find((s) => s.stage === 'Подача')!;
    expect(documents.description).toContain('Лёгкий университет');
    expect(documents.description).not.toContain('Сложный университет');
    expect(apply.description).toContain('Лёгкий университет');
  });

  it('mentions the best scholarship by name when one exists', () => {
    const country = makeCountry();
    const scholarships = [
      makeScholarship('Малая стипендия', 30),
      makeScholarship('Большая стипендия', 80),
    ];
    const steps = buildPlanSteps(
      profile(3.5, 6.5, 1000),
      country,
      [],
      scholarships,
    );

    const finance = steps.find((s) => s.stage === 'Финансы')!;
    expect(finance.title).toContain('Большая стипендия');
    expect(finance.description).toContain('80%');
  });

  it('falls back to a budget-based finance step when there are no scholarships', () => {
    const country = makeCountry({ avgMonthlyCostUsd: 1234 });
    const steps = buildPlanSteps(profile(3.5, 6.5, 1000), country, [], []);

    const finance = steps.find((s) => s.stage === 'Финансы')!;
    expect(finance.title).toBe('Подтверждение финансирования');
    expect(finance.description).toContain('1234');
  });
});
