import { StudentProfile } from '../domain/student-profile';
import { Country } from '../domain/country';
import { University } from '../domain/university';
import { Scholarship } from '../domain/scholarship';

export interface PlanStep {
  stage: string;
  title: string;
  description: string;
  monthFrom: number;
  monthTo: number;
}

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

const CREATIVE_FIELD_PATTERN =
  /it|дизайн|архитект|медиа|искусств|design|media/i;

export interface VisaInfoHint {
  applyMonthsBefore: number;
}

/**
 * Собственный генератор плана подготовки: правила по профилю студента и
 * фактам из БД (университеты и стипендии страны), без обращения к внешнему
 * ИИ. Заменяет LLM-вызов в server/src/study/plan.service.ts.
 */
export function buildPlanSteps(
  profile: StudentProfile,
  country: Country,
  universities: University[],
  scholarships: Scholarship[],
  visaInfo: VisaInfoHint | null = null,
): PlanStep[] {
  const requiredIelts =
    universities.length > 0
      ? average(universities.map((u) => u.minIelts))
      : 6.0;
  const ieltsGap = requiredIelts - profile.ielts;

  const languageStep: PlanStep =
    ieltsGap > 0.3
      ? {
          stage: 'Язык',
          title: 'Подготовка к языковому экзамену',
          description:
            `Текущий IELTS ${profile.ielts.toFixed(1)}, у местных вузов в среднем требуют ` +
            `${requiredIelts.toFixed(1)} - нужно подтянуть балл минимум на ${ieltsGap.toFixed(1)}.`,
          monthFrom: 1,
          monthTo: 4,
        }
      : {
          stage: 'Язык',
          title: 'Поддержание языкового уровня',
          description:
            `IELTS ${profile.ielts.toFixed(1)} уже соответствует среднему требованию местных вузов ` +
            `(${requiredIelts.toFixed(1)}) - держи уровень практикой и пробными тестами.`,
          monthFrom: 1,
          monthTo: 3,
        };

  const feasible = universities.filter((u) =>
    u.meetsMinimum(profile.gpa, profile.ielts),
  );
  const targetUnis = (feasible.length > 0 ? feasible : universities).slice(
    0,
    3,
  );
  const uniNames = targetUnis.map((u) => u.name);

  const documentsStep: PlanStep = {
    stage: 'Документы',
    title: 'Сбор документов',
    description:
      uniNames.length > 0
        ? `Аттестаты, переводы, мотивационное письмо и рекомендации - под требования ${uniNames.join(', ')}.`
        : 'Аттестаты, переводы, мотивационное письмо и рекомендательные письма.',
    monthFrom: 2,
    monthTo: 5,
  };

  const motivationStep: PlanStep = {
    stage: 'Документы',
    title: 'Написать мотивационное письмо',
    description:
      'Черновик и проверка на клише, объём и конкретику - конструктор на странице «Мотивационное письмо».',
    monthFrom: 2,
    monthTo: 4,
  };

  const portfolioStep: PlanStep | null = CREATIVE_FIELD_PATTERN.test(
    profile.field,
  )
    ? {
        stage: 'Документы',
        title: 'Подготовить портфолио',
        description:
          'Для направления, которое ты указал, портфолио часто усиливает заявку - шаблон описания проекта на странице «Портфолио».',
        monthFrom: 2,
        monthTo: 5,
      }
    : null;

  const examsStep: PlanStep = {
    stage: 'Экзамены',
    title: 'Сдача языкового экзамена и вступительных тестов',
    description:
      'Запланировать и сдать все требуемые университетом экзамены с запасом времени на пересдачу.',
    monthFrom: 3,
    monthTo: 6,
  };

  const applyStep: PlanStep = {
    stage: 'Подача',
    title: 'Подача заявок в университеты',
    description:
      uniNames.length > 0
        ? `Подать документы в ${uniNames.join(', ')} до их дедлайнов.`
        : 'Подать документы в выбранные университеты до их дедлайнов.',
    monthFrom: 5,
    monthTo: 7,
  };

  const bestScholarship =
    scholarships.length > 0
      ? scholarships.reduce((a, b) =>
          b.coveragePercent > a.coveragePercent ? b : a,
        )
      : null;

  const financeStep: PlanStep = bestScholarship
    ? {
        stage: 'Финансы',
        title: `Заявка на стипендию «${bestScholarship.name}»`,
        description:
          `Покрытие до ${bestScholarship.coveragePercent}%. ${bestScholarship.description} ` +
          'Параллельно подготовь подтверждение платёжеспособности на случай, если стипендию не дадут.',
        monthFrom: 5,
        monthTo: 8,
      }
    : {
        stage: 'Финансы',
        title: 'Подтверждение финансирования',
        description: `Подготовь подтверждение платёжеспособности: средние расходы на жизнь - около ${Math.round(country.avgMonthlyCostUsd)} USD в месяц.`,
        monthFrom: 5,
        monthTo: 8,
      };

  const visaMonthFrom = visaInfo
    ? Math.max(1, 12 - visaInfo.applyMonthsBefore)
    : 8;
  const visaMonthTo = Math.min(12, visaMonthFrom + 2);
  const visaStep: PlanStep = {
    stage: 'Виза',
    title: 'Подать на студенческую визу',
    description: visaInfo
      ? `Подавать документы на визу лучше за ${visaInfo.applyMonthsBefore} мес. до начала учёбы. Пошаговая инструкция и чек-лист - на странице «Виза и документы».`
      : 'После получения приглашения подать документы на визу в посольство. Детали процедуры - на странице страны.',
    monthFrom: visaMonthFrom,
    monthTo: visaMonthTo,
  };

  const moveStep: PlanStep = {
    stage: 'Переезд',
    title: 'Подготовка к переезду',
    description:
      'Жильё, билеты, страховка и финальные формальности перед отъездом.',
    monthFrom: 10,
    monthTo: 12,
  };

  const steps = [
    languageStep,
    documentsStep,
    motivationStep,
    ...(portfolioStep ? [portfolioStep] : []),
    examsStep,
    applyStep,
    financeStep,
    visaStep,
    moveStep,
  ];
  return steps;
}
