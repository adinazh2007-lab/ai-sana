import { Injectable } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service';
import { UniversitiesService } from '../universities/universities.service';
import { ScholarshipsService } from '../scholarships/scholarships.service';
import { AttractionsService } from '../attractions/attractions.service';
import { PrismaService } from '../prisma/prisma.service';
import { Country } from '../domain/country';
import { AiSource } from '../domain/recommendation';
import { buildRouteIdea } from '../travel/travel-generator';
import { ChatMessageDto } from './dto/chat-input.dto';

const GREETING_ANSWER =
  'Привет! Я советник AI Sana. Спрашивай про учёбу (шанс поступления, стипендии, университеты) ' +
  'или про путешествия (бюджет, сезон, достопримечательности) - можно сразу назвать интересующую страну.';

const THANKS_ANSWER =
  'Рад помочь! Если появятся ещё вопросы по странам из каталога - пиши.';

const CAPABILITIES_ANSWER =
  'Я отвечаю на вопросы по странам из каталога: визы, стипендии, университеты, бюджет, ' +
  'а для путешествий ещё и идею маршрута. Назови страну и что тебя интересует.';

const GENERAL_FALLBACK =
  'Не нашёл в вопросе страну из каталога. Назови страну ("Германия", "США", "Грузия" и т.п.) ' +
  'и что именно интересует - визу, стипендии, университеты, бюджет или маршрут. ' +
  'Те же данные без ИИ есть в разделе каталога.';

function containsAny(text: string, needles: string[]): boolean {
  return needles.some((n) => text.includes(n));
}

/**
 * Обрезает падежное окончание слова, чтобы "Германии"/"Германию" совпадали
 * со словарным "Германия". Грубая эвристика без словаря правил русского
 * языка, но для короткого списка стран из seed-данных этого достаточно.
 */
function stemWord(word: string): string {
  const lower = word.toLowerCase();
  if (lower.length <= 4) return lower;
  if (lower.length === 5) return lower.slice(0, -1);
  return lower.slice(0, -2);
}

function countryStems(name: string): string[] {
  return name
    .split(' ')
    .filter((w) => w.length >= 3)
    .map(stemWord);
}

function findMentionedCountry(
  lower: string,
  countries: Country[],
): Country | undefined {
  return countries.find((c) =>
    countryStems(c.name).some((stem) => lower.includes(stem)),
  );
}

/**
 * Собственный чат-ответчик: намерение определяется по ключевым словам,
 * факты берутся из БД, ответ собирается шаблонами. Без обращения к внешнему
 * ИИ - заменяет LlmProvider-вызов в server-rust-legacy/src/services/chat_service.rs.
 */
@Injectable()
export class ChatResponderService {
  constructor(
    private readonly countries: CountriesService,
    private readonly universities: UniversitiesService,
    private readonly scholarships: ScholarshipsService,
    private readonly attractions: AttractionsService,
    private readonly prisma: PrismaService,
  ) {}

  async respond(
    message: string,
    history: ChatMessageDto[],
  ): Promise<{ text: string; source: AiSource }> {
    const lower = message.trim().toLowerCase();
    const allCountries = await this.countries.list();

    const matchedCountry =
      findMentionedCountry(lower, allCountries) ??
      this.findCountryInHistory(history, allCountries);

    if (matchedCountry) {
      return {
        text: await this.answerAboutCountry(matchedCountry, lower),
        source: 'ai',
      };
    }

    if (
      containsAny(lower, ['привет', 'здравств', 'добрый день', 'добрый вечер'])
    ) {
      return { text: GREETING_ANSWER, source: 'ai' };
    }
    if (containsAny(lower, ['спасибо', 'благодар'])) {
      return { text: THANKS_ANSWER, source: 'ai' };
    }
    if (containsAny(lower, ['что ты умеешь', 'кто ты', 'помощь', 'help'])) {
      return { text: CAPABILITIES_ANSWER, source: 'ai' };
    }

    return { text: GENERAL_FALLBACK, source: 'fallback' };
  }

  private findCountryInHistory(
    history: ChatMessageDto[],
    countries: Country[],
  ): Country | undefined {
    for (let i = history.length - 1; i >= 0; i -= 1) {
      const found = findMentionedCountry(
        history[i].content.toLowerCase(),
        countries,
      );
      if (found) return found;
    }
    return undefined;
  }

  private async answerAboutCountry(
    country: Country,
    lower: string,
  ): Promise<string> {
    if (containsAny(lower, ['виза', 'visa'])) {
      const visa = await this.prisma.visaInfo.findUnique({
        where: { countrySlug: country.slug },
      });
      if (!visa) {
        return (
          `${country.summary} ` +
          `Если нужны детали визы - уточняй на странице страны "${country.name}" в разделе "Учёба".`
        );
      }
      return (
        `${country.name} - ${visa.visaType}. Куда подавать: ${visa.whereToApply}. ` +
        `Срок рассмотрения: ${visa.processingTime}. Подавать документы лучше за ${visa.applyMonthsBefore} мес. до начала учёбы. ` +
        `Подробная инструкция и чек-лист - на странице /study/visa?country=${country.slug}.`
      );
    }

    if (containsAny(lower, ['документ', 'докумен'])) {
      const links = await this.prisma.countryDocument.findMany({
        where: { countrySlug: country.slug, required: true },
        include: { document: true },
      });
      if (links.length === 0) {
        return `${country.name}: пока нет списка документов в базе.`;
      }
      const list = links
        .slice(0, 5)
        .map((l) => l.document.title)
        .join(', ');
      return `${country.name} - основные документы: ${list}. Полный персональный чек-лист - на странице /study/visa?country=${country.slug}.`;
    }

    if (
      containsAny(lower, ['мотивацион', 'сопроводительн', 'motivation letter'])
    ) {
      return (
        'Помогаем написать своё письмо, которое звучит как вы: гайд по структуре, конструктор черновика ' +
        'и проверка на клише и конкретику - на странице /study/guides/motivation-letter.'
      );
    }

    if (containsAny(lower, ['портфолио', 'portfolio'])) {
      return (
        `Для направлений вроде IT, дизайна или медиа портфолио часто усиливает заявку в ${country.name}. ` +
        'Что включать и шаблон описания проекта - на странице /study/guides/portfolio.'
      );
    }

    if (containsAny(lower, ['стипенд'])) {
      const scholars = await this.scholarships.listByCountrySlug(country.slug);
      if (scholars.length === 0) {
        return `${country.name}: пока нет стипендий в базе.`;
      }
      const list = scholars
        .slice(0, 3)
        .map((s) => `${s.name} (покрытие до ${s.coveragePercent}%)`)
        .join(', ');
      return `${country.name} - стипендии: ${list}. Подробности и дедлайны - в разделе "Стипендии" на странице страны.`;
    }

    if (containsAny(lower, ['универ', 'вуз'])) {
      const unis = await this.universities.listByCountrySlug(country.slug);
      if (unis.length === 0) {
        return `${country.name}: пока нет университетов в базе.`;
      }
      const list = unis
        .slice(0, 3)
        .map(
          (u) =>
            `${u.name} (мин. GPA ${u.minGpa.toFixed(1)}, IELTS ${u.minIelts.toFixed(1)})`,
        )
        .join('; ');
      return `${country.name} - университеты: ${list}.`;
    }

    if (
      containsAny(lower, [
        'бюджет',
        'расход',
        'стоимост',
        'цена',
        'дешев',
        'дорог',
      ])
    ) {
      return `${country.name}: средние расходы на жизнь - около ${country.avgMonthlyCostUsd} USD в месяц (валюта - ${country.currency}).`;
    }

    if (
      containsAny(lower, [
        'маршрут',
        'достопримеч',
        'посмотреть',
        'что посетить',
      ])
    ) {
      const attrs = await this.attractions.listByCountrySlug(country.slug);
      return buildRouteIdea(country, attrs);
    }

    return (
      `${country.name} (${country.region}): ${country.summary} ` +
      `Средние расходы - около ${country.avgMonthlyCostUsd} USD в месяц, языки - ${country.languagesVec().join(', ')}.`
    );
  }
}
