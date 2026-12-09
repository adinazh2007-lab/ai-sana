import { Country } from '../domain/country';
import { University } from '../domain/university';
import { Scholarship } from '../domain/scholarship';

export interface CountryComparisonEntry {
  country: Country;
  universities: University[];
  scholarships: Scholarship[];
}

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function countryWord(n: number): string {
  const lastTwo = n % 100;
  const last = n % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return 'стран';
  if (last === 1) return 'страна';
  if (last >= 2 && last <= 4) return 'страны';
  return 'стран';
}

/**
 * Собственный генератор резюме сравнения стран: правила по уже посчитанным
 * фактам (расходы, требования университетов, стипендии), без обращения к
 * внешнему ИИ. Заменяет LLM-вызов в server/src/study/compare.service.ts.
 */
export function buildCompareSummary(entries: CountryComparisonEntry[]): string {
  const names = entries.map((e) => e.country.name);
  const sentences: string[] = [
    `Сравниваем ${entries.length} ${countryWord(entries.length)}: ${names.join(', ')}.`,
  ];

  const cheapest = entries.reduce((a, b) =>
    b.country.avgMonthlyCostUsd < a.country.avgMonthlyCostUsd ? b : a,
  );
  const priciest = entries.reduce((a, b) =>
    b.country.avgMonthlyCostUsd > a.country.avgMonthlyCostUsd ? b : a,
  );
  if (cheapest.country.slug !== priciest.country.slug) {
    sentences.push(
      `${cheapest.country.name} дешевле всего по расходам в месяц (${cheapest.country.avgMonthlyCostUsd} USD), ` +
        `${priciest.country.name} - дороже всего (${priciest.country.avgMonthlyCostUsd} USD).`,
    );
  } else {
    sentences.push(
      `Расходы в месяц у сравниваемых стран сопоставимы - около ${cheapest.country.avgMonthlyCostUsd} USD.`,
    );
  }

  const withUnis = entries.filter((e) => e.universities.length > 0);
  if (withUnis.length > 0) {
    const easiest = withUnis.reduce((a, b) =>
      average(b.universities.map((u) => u.minIelts)) <
      average(a.universities.map((u) => u.minIelts))
        ? b
        : a,
    );
    sentences.push(
      `${easiest.country.name}: у вузов в среднем самое низкое требование по IELTS среди сравниваемых стран.`,
    );
  }

  const allScholarships = entries.flatMap((e) =>
    e.scholarships.map((s) => ({ country: e.country, scholarship: s })),
  );
  if (allScholarships.length > 0) {
    const best = allScholarships.reduce((a, b) =>
      b.scholarship.coveragePercent > a.scholarship.coveragePercent ? b : a,
    );
    sentences.push(
      `Самая выгодная стипендия из сравниваемых стран - «${best.scholarship.name}» ` +
        `(${best.country.name}, покрытие до ${best.scholarship.coveragePercent}%).`,
    );
  }

  const englishFriendly = entries
    .filter((e) => e.country.englishFriendly)
    .map((e) => e.country.name);
  if (englishFriendly.length > 0 && englishFriendly.length < entries.length) {
    sentences.push(
      `Без знания местного языка легче учиться здесь: ${englishFriendly.join(', ')}.`,
    );
  }

  sentences.push(
    'Точные условия и дедлайны уточняйте на сайтах университетов.',
  );

  return sentences.join(' ');
}
