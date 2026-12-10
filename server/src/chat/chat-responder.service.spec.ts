import { ChatResponderService } from './chat-responder.service';
import { CountriesService } from '../countries/countries.service';
import { UniversitiesService } from '../universities/universities.service';
import { ScholarshipsService } from '../scholarships/scholarships.service';
import { AttractionsService } from '../attractions/attractions.service';
import { Country } from '../domain/country';
import { University } from '../domain/university';
import { Scholarship } from '../domain/scholarship';
import { Attraction } from '../domain/attraction';
import { PrismaService } from '../prisma/prisma.service';

function makeCountry(slug: string, name: string): Country {
  return new Country({
    slug,
    name,
    region: 'Test',
    mode: 'study',
    heroImage: null,
    summary: `Краткое описание ${name}.`,
    languages: [],
    currency: 'USD',
    avgMonthlyCostUsd: 777,
    englishFriendly: true,
    isDemoData: true,
    bestSeason: null,
  });
}

function build(countries: Country[], scholarships: Scholarship[] = []) {
  const countriesService = {
    list: jest.fn().mockResolvedValue(countries),
  } as unknown as CountriesService;
  const universitiesService = {
    listByCountrySlug: jest.fn().mockResolvedValue([] as University[]),
  } as unknown as UniversitiesService;
  const scholarshipsService = {
    listByCountrySlug: jest.fn().mockResolvedValue(scholarships),
  } as unknown as ScholarshipsService;
  const attractionsService = {
    listByCountrySlug: jest.fn().mockResolvedValue([] as Attraction[]),
  } as unknown as AttractionsService;
  const prisma = {
    visaInfo: { findUnique: jest.fn().mockResolvedValue(null) },
    countryDocument: { findMany: jest.fn().mockResolvedValue([]) },
  } as unknown as PrismaService;

  return new ChatResponderService(
    countriesService,
    universitiesService,
    scholarshipsService,
    attractionsService,
    prisma,
  );
}

describe('ChatResponderService (own rule-based chat)', () => {
  it('greets without naming a country', async () => {
    const service = build([makeCountry('germany', 'Германия')]);
    const { text, source } = await service.respond('Привет!', []);
    expect(text).toContain('AI Sana');
    expect(source).toBe('ai');
  });

  it('answers about scholarships when a country and keyword match', async () => {
    const germany = makeCountry('germany', 'Германия');
    const scholarship = new Scholarship({
      id: 's1',
      countrySlug: 'germany',
      name: 'DAAD',
      coveragePercent: 100,
      englishFriendly: true,
      deadline: null,
      description: '',
      isDemoData: true,
    });
    const service = build([germany], [scholarship]);

    const { text, source } = await service.respond(
      'Какие стипендии есть в Германии?',
      [],
    );
    expect(text).toContain('DAAD');
    expect(text).toContain('100%');
    expect(source).toBe('ai');
  });

  it('answers with the country summary for a visa question', async () => {
    const usa = makeCountry('usa', 'США');
    const service = build([usa]);

    const { text } = await service.respond('Как получить визу в США?', []);
    expect(text).toContain('Краткое описание США');
  });

  it('falls back to the general answer when no country or keyword matches', async () => {
    const service = build([makeCountry('germany', 'Германия')]);
    const { text, source } = await service.respond('Расскажи что-нибудь', []);
    expect(source).toBe('fallback');
    expect(text).toContain('каталог');
  });

  it('reuses a country mentioned earlier in the history for a follow-up question', async () => {
    const germany = makeCountry('germany', 'Германия');
    const service = build([germany]);

    const { text } = await service.respond('А какой там бюджет?', [
      { role: 'user', content: 'Расскажи про Германию' },
      { role: 'assistant', content: 'Германия - хороший вариант.' },
    ]);
    expect(text).toContain('777');
  });
});
