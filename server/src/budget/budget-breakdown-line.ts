export class BudgetBreakdownLine {
  label!: string;
  value!: number;
  percent!: number;
}

export class BudgetResult {
  monthlyTotal!: number;
  yearlyTotal!: number;
  breakdown!: BudgetBreakdownLine[];
}
