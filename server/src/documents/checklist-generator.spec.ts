import { buildDocumentChecklist } from './checklist-generator';
import { DocumentTemplate } from '../domain/document-template';
import { CountryDocument } from '../domain/country-document';
import { Scholarship } from '../domain/scholarship';
import { University } from '../domain/university';

function doc(
  key: string,
  category: 'admission' | 'visa' | 'scholarship',
  guideSlug: string | null = null,
): DocumentTemplate {
  return new DocumentTemplate({
    key,
    title: key,
    description: `Описание ${key}`,
    category,
    howToGet: `Как получить ${key}`,
    guideSlug,
  });
}

function link(
  documentKey: string,
  required: boolean,
  note: string | null = null,
): CountryDocument {
  return new CountryDocument({
    countrySlug: 'test',
    documentKey,
    required,
    note,
  });
}

function university(minIelts: number): University {
  return new University({
    id: 'u1',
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

function scholarship(): Scholarship {
  return new Scholarship({
    id: 's1',
    countrySlug: 'test',
    name: 'Стипендия',
    coveragePercent: 100,
    englishFriendly: true,
    deadline: null,
    description: '',
    isDemoData: true,
  });
}

const baseDocuments = [
  { link: link('passport', true), document: doc('passport', 'visa') },
  { link: link('ielts', true), document: doc('ielts', 'admission') },
  {
    link: link('motivation_letter', true),
    document: doc('motivation_letter', 'admission', 'motivation-letter'),
  },
  {
    link: link('recommendation', true),
    document: doc('recommendation', 'admission'),
  },
];

describe('buildDocumentChecklist (own checklist generator)', () => {
  it('returns the base required documents for the country', () => {
    const items = buildDocumentChecklist({
      countryDocuments: baseDocuments,
      scholarships: [],
      universities: [],
      applyMonthsBefore: 4,
    });

    expect(items.map((i) => i.key)).toEqual(
      expect.arrayContaining([
        'passport',
        'ielts',
        'motivation_letter',
        'recommendation',
      ]),
    );
    expect(items.find((i) => i.key === 'passport')!.required).toBe(true);
  });

  it('flags the IELTS item when the score is below the country average requirement', () => {
    const items = buildDocumentChecklist({
      countryDocuments: baseDocuments,
      scholarships: [],
      universities: [university(7.0)],
      applyMonthsBefore: 4,
      ielts: 5.5,
    });

    const ieltsItem = items.find((i) => i.key === 'ielts')!;
    expect(ieltsItem.note).toContain('пересдать');
  });

  it('does not flag IELTS when the score already meets the requirement', () => {
    const items = buildDocumentChecklist({
      countryDocuments: baseDocuments,
      scholarships: [],
      universities: [university(6.0)],
      applyMonthsBefore: 4,
      ielts: 7.0,
    });

    expect(items.find((i) => i.key === 'ielts')!.note).toBeUndefined();
  });

  it('adds a scholarship-category block when the country has scholarships', () => {
    const items = buildDocumentChecklist({
      countryDocuments: baseDocuments,
      scholarships: [scholarship()],
      universities: [],
      applyMonthsBefore: 4,
    });

    const scholarshipItems = items.filter((i) => i.category === 'scholarship');
    expect(scholarshipItems.length).toBeGreaterThan(0);
    expect(scholarshipItems.every((i) => i.required === false)).toBe(true);
  });

  it('recommends a portfolio for an IT target field', () => {
    const items = buildDocumentChecklist({
      countryDocuments: baseDocuments,
      scholarships: [],
      universities: [],
      applyMonthsBefore: 4,
      targetField: 'IT и инженерия',
    });

    const portfolio = items.find((i) => i.key === 'portfolio');
    expect(portfolio).toBeDefined();
    expect(portfolio!.required).toBe(false);
  });

  it('does not recommend a portfolio for an unrelated target field', () => {
    const items = buildDocumentChecklist({
      countryDocuments: baseDocuments,
      scholarships: [],
      universities: [],
      applyMonthsBefore: 4,
      targetField: 'Медицина',
    });

    expect(items.find((i) => i.key === 'portfolio')).toBeUndefined();
  });
});
