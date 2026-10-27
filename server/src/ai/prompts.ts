import { StudentProfile } from '../domain/student-profile';
import { Country } from '../domain/country';
import { Attraction } from '../domain/attraction';

export interface Prompt {
  system: string;
  user: string;
}

const JSON_ONLY_RULE =
  'Отвечай ровно одним валидным JSON-объектом без markdown, без обратных кавычек и без пояснений. ' +
  'Используй только факты из переданного контекста, не придумывай числа, которых там нет.';

function profileSummary(profile: StudentProfile): string {
  return `Профиль студента: GPA ${profile.gpa}, IELTS ${profile.ielts}, бюджет ${profile.budgetUsd} USD/мес, направление "${profile.field}".`;
}

export function recommendPrompt(
  profile: StudentProfile,
  ragFacts: string,
): Prompt {
  return {
    system:
      `Ты - советник по учёбе за рубежом. ${JSON_ONLY_RULE} ` +
      'Схема ответа: {"items":[{"countrySlug": string,"countryName": string,"matchPercent": number (0-100),"reasons": [3 строки]}]}.',
    user: `${profileSummary(profile)}\n\nДанные по странам:\n${ragFacts}\n\nОбъясни для каждой страны, почему она подходит (3 коротких причины на русском).`,
  };
}

export function planPrompt(
  profile: StudentProfile,
  country: Country,
  ragFacts: string,
): Prompt {
  return {
    system:
      `Ты - советник по подготовке к поступлению. ${JSON_ONLY_RULE} ` +
      'Схема ответа: {"items":[{"stage": string,"title": string,"description": string,"monthFrom": number,"monthTo": number}]}. ' +
      'Составь план на 6-12 месяцев из 6-9 этапов.',
    user: `${profileSummary(profile)}\n\nСтрана: ${country.name}\n\nДанные:\n${ragFacts}\n\nСоставь пошаговый план подготовки к поступлению.`,
  };
}

export function comparePrompt(countries: Country[], ragFacts: string): Prompt {
  const names = countries.map((c) => c.name).join(', ');
  return {
    system:
      `Ты - советник по учёбе за рубежом. ${JSON_ONLY_RULE} ` +
      'Схема ответа: {"summary": string}. Напиши 3-5 предложений на русском.',
    user: `Сравни страны: ${names}.\n\nДанные:\n${ragFacts}\n\nДай краткое резюме сравнения.`,
  };
}

export function travelRoutePrompt(
  country: Country,
  attractions: Attraction[],
): Prompt {
  const list = attractions
    .map((a) => `- ${a.name}: ${a.description}`)
    .join('\n');
  return {
    system:
      `Ты - гид-советник по путешествиям. ${JSON_ONLY_RULE} ` +
      'Схема ответа: {"routeIdea": string}. Напиши 3-5 предложений на русском.',
    user: `Страна: ${country.name}\n\nДостопримечательности:\n${list}\n\nПредложи идею маршрута на несколько дней.`,
  };
}

export interface TravelDestinationInput {
  countrySlug: string;
  countryName: string;
  matchPercent: number;
}

export function travelRecommendPrompt(
  destinations: TravelDestinationInput[],
): Prompt {
  const list = destinations
    .map(
      (d) =>
        `- ${d.countryName} (${d.countrySlug}), совпадение ${d.matchPercent}%`,
    )
    .join('\n');
  return {
    system:
      `Ты - советник по путешествиям. ${JSON_ONLY_RULE} ` +
      'Схема ответа: {"items":[{"countrySlug": string,"description": string}]}. ' +
      'Для каждого направления напиши 1-2 предложения на русском.',
    user: `Направления:\n${list}\n\nНапиши короткое привлекательное описание для каждого.`,
  };
}

export function chatPrompt(
  ragFacts: string,
  profileHint: string | null,
  historyText: string,
  question: string,
): Prompt {
  return {
    system:
      'Ты - ИИ-советник сервиса "AI Sana" по учёбе за рубежом и путешествиям. ' +
      'Отвечай простым текстом на русском, 3-6 предложений, без markdown-таблиц. ' +
      'Используй только факты из переданного контекста, не придумывай числа.',
    user:
      `Данные по странам:\n${ragFacts}\n\n` +
      (profileHint
        ? `Подсказка о профиле пользователя: ${profileHint}\n\n`
        : '') +
      (historyText ? `История диалога:\n${historyText}\n\n` : '') +
      `Вопрос пользователя: ${question}`,
  };
}
