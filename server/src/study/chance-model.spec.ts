import {
  CountryStats,
  buildFeatures,
  predictChance,
  predictProbability,
} from './chance-model';

/**
 * Контрольные примеры посчитаны в Python (ml/train_chance_model.py) тем же
 * набором весов. Если тест падает, значит формулы признаков или прямой проход
 * в TypeScript разошлись с обучением.
 */
const STATS: Record<string, CountryStats> = {
  'south-korea': {
    reqGpa: 3.4333,
    reqIelts: 6.1667,
    costUsd: 900,
    tuitionMonthUsd: 666.6667,
  },
  usa: {
    reqGpa: 3.4667,
    reqIelts: 6.5,
    costUsd: 2000,
    tuitionMonthUsd: 3333.3333,
  },
  germany: {
    reqGpa: 3.2667,
    reqIelts: 6.3333,
    costUsd: 850,
    tuitionMonthUsd: 0,
  },
  poland: {
    reqGpa: 3.0333,
    reqIelts: 5.8333,
    costUsd: 600,
    tuitionMonthUsd: 286.1111,
  },
};

describe('chance neural network', () => {
  const golden: Array<[number, number, number, string, number]> = [
    [3.4, 6.5, 1000, 'south-korea', 0.379016],
    [3.0, 5.5, 300, 'usa', 0.061563],
    [3.9, 7.5, 2000, 'germany', 0.992267],
    [2.5, 5.0, 500, 'poland', 0.044394],
  ];

  it.each(golden)(
    'matches the Python result for GPA %f / IELTS %f / budget %i in %s',
    (gpa, ielts, budget, country, expected) => {
      const p = predictChance(gpa, ielts, budget, STATS[country]);
      expect(p).toBeCloseTo(expected, 3);
    },
  );

  it('builds exactly 10 input features', () => {
    expect(buildFeatures(3.4, 6.5, 1000, STATS['south-korea'])).toHaveLength(
      10,
    );
  });

  it('keeps the budget feature finite for zero and huge budgets', () => {
    for (const budget of [0, 50, 10000]) {
      const features = buildFeatures(3.0, 6.0, budget, STATS['germany']);
      expect(features.every((v) => Number.isFinite(v))).toBe(true);
    }
  });

  it('always returns a probability between 0 and 1', () => {
    for (const gpa of [0, 2, 4]) {
      for (const ielts of [0, 6, 9]) {
        const p = predictChance(gpa, ielts, 800, STATS['usa']);
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(1);
      }
    }
  });

  it('gives a higher chance for a stronger GPA when everything else is equal', () => {
    const weak = predictChance(3.0, 6.5, 1200, STATS['south-korea']);
    const strong = predictChance(3.8, 6.5, 1200, STATS['south-korea']);
    expect(strong).toBeGreaterThan(weak);
  });

  it('rejects nothing on an all-zero input (forward pass is total)', () => {
    expect(
      Number.isFinite(predictProbability(new Array<number>(10).fill(0))),
    ).toBe(true);
  });
});
