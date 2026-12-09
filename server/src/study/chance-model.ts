import { CHANCE_MODEL_LAYERS } from './model/chance-model.weights';

/**
 * Характеристики страны, которые видит нейросеть. Считаются из таблицы
 * университетов, так что новая страна в базе работает без переобучения.
 */
export interface CountryStats {
  /** Средний минимальный GPA университетов страны (шкала 0-4). */
  reqGpa: number;
  /** Средний минимальный IELTS университетов страны. */
  reqIelts: number;
  /** Средние расходы на жизнь в месяц, USD. */
  costUsd: number;
  /** Средняя стоимость обучения в месяц (год / 12), USD. */
  tuitionMonthUsd: number;
}

/**
 * Превращает профиль и страну в 10 чисел для входа сети. Формулы признаков
 * совпадают с функцией features() в ml/train_chance_model.py: если менять
 * здесь, нужно менять и там, иначе сеть получит не то, чему училась.
 */
export function buildFeatures(
  gpa: number,
  ielts: number,
  budgetUsd: number,
  s: CountryStats,
): number[] {
  // сеть училась на бюджете 100-2000 USD, за пределами берём границу
  const budgetForLog = Math.min(Math.max(budgetUsd, 100), 2000);
  return [
    gpa / 4,
    ielts / 9,
    Math.log(budgetForLog / 100) / Math.log(20),
    s.reqGpa / 4,
    s.reqIelts / 9,
    s.costUsd / 2000,
    s.tuitionMonthUsd / 5000,
    gpa - s.reqGpa,
    (ielts - s.reqIelts) / 2,
    Math.tanh((budgetUsd - s.costUsd - s.tuitionMonthUsd) / 600),
  ];
}

/** Прямой проход по сети: вход 10 чисел, выход вероятность от 0 до 1. */
export function predictProbability(input: number[]): number {
  let a = input;
  for (const layer of CHANCE_MODEL_LAYERS) {
    const next: number[] = new Array<number>(layer.b.length);
    for (let j = 0; j < layer.b.length; j += 1) {
      let z = layer.b[j];
      for (let i = 0; i < a.length; i += 1) {
        z += a[i] * layer.W[i][j];
      }
      next[j] =
        layer.activation === 'tanh' ? Math.tanh(z) : 1 / (1 + Math.exp(-z));
    }
    a = next;
  }
  return a[0];
}

/** Шанс поступления в долях единицы для одного профиля и одной страны. */
export function predictChance(
  gpa: number,
  ielts: number,
  budgetUsd: number,
  s: CountryStats,
): number {
  return predictProbability(buildFeatures(gpa, ielts, budgetUsd, s));
}
