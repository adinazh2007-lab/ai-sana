import { Injectable } from '@nestjs/common';
import { BudgetInputDto } from './dto/budget-input.dto';
import { BudgetResult } from './budget-breakdown-line';

/**
 * Повторяет server-rust-legacy/src/services/budget_service.rs - чистая
 * арифметика без БД и ИИ. tuition делится на 12 с усечением (как integer
 * division в Rust), не обычным / - иначе дробные центы разъедутся с Rust.
 */
@Injectable()
export class BudgetService {
  calc(input: BudgetInputDto): BudgetResult {
    const tuitionPerMonth = Math.trunc(input.tuition / 12);
    const monthlyTotal =
      input.rent + input.food + input.transport + input.other + tuitionPerMonth;
    const yearlyTotal =
      (input.rent + input.food + input.transport + input.other) * 12 +
      input.tuition;

    const lines: [string, number][] = [
      ['Жильё', input.rent],
      ['Еда', input.food],
      ['Транспорт', input.transport],
      ['Обучение (в месяц)', tuitionPerMonth],
      ['Прочее', input.other],
    ];

    const breakdown = lines.map(([label, value]) => ({
      label,
      value,
      percent: monthlyTotal > 0 ? Math.round((value / monthlyTotal) * 100) : 0,
    }));

    return { monthlyTotal, yearlyTotal, breakdown };
  }
}
