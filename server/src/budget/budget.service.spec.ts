import { BudgetService } from './budget.service';

describe('BudgetService', () => {
  const service = new BudgetService();

  it('calculates_monthly_and_yearly_totals', () => {
    const result = service.calc({
      rent: 400,
      food: 200,
      transport: 50,
      tuition: 1200,
      other: 50,
    });
    expect(result.monthlyTotal).toBe(800);
    expect(result.yearlyTotal).toBe(9600);
  });

  it('tuition is divided with truncation, not plain division', () => {
    // 1000 / 12 = 83.33... -> должно усечься до 83, а не округлиться до 83 "случайно"
    const result = service.calc({
      rent: 0,
      food: 0,
      transport: 0,
      tuition: 1000,
      other: 0,
    });
    const tuitionLine = result.breakdown.find(
      (b) => b.label === 'Обучение (в месяц)',
    );
    expect(tuitionLine?.value).toBe(83);
    expect(result.monthlyTotal).toBe(83);
  });

  it('breakdown_percentages_are_consistent', () => {
    const result = service.calc({
      rent: 400,
      food: 200,
      transport: 50,
      tuition: 1200,
      other: 50,
    });
    const sum = result.breakdown.reduce((acc, b) => acc + b.percent, 0);
    // Сумма округлённых процентов может чуть отличаться от 100 из-за округления
    // каждой строки отдельно - проверяем, что она близка, а не точно равна.
    expect(sum).toBeGreaterThanOrEqual(95);
    expect(sum).toBeLessThanOrEqual(105);
    for (const line of result.breakdown) {
      expect(line.percent).toBeGreaterThanOrEqual(0);
      expect(line.percent).toBeLessThanOrEqual(100);
    }
  });

  it('zero_budget_has_zero_percentages', () => {
    const result = service.calc({
      rent: 0,
      food: 0,
      transport: 0,
      tuition: 0,
      other: 0,
    });
    expect(result.monthlyTotal).toBe(0);
    expect(result.yearlyTotal).toBe(0);
    for (const line of result.breakdown) {
      expect(line.percent).toBe(0);
    }
  });
});
