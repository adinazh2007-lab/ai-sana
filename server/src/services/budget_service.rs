use serde::{Deserialize, Serialize};
use validator::Validate;

#[derive(Debug, Clone, Serialize, Deserialize, Validate)]
#[serde(rename_all = "camelCase")]
pub struct BudgetInput {
    #[validate(range(min = 0, max = 100_000))]
    pub rent: i32,
    #[validate(range(min = 0, max = 100_000))]
    pub food: i32,
    #[validate(range(min = 0, max = 100_000))]
    pub transport: i32,
    #[validate(range(min = 0, max = 1_000_000))]
    pub tuition: i32,
    #[validate(range(min = 0, max = 100_000))]
    pub other: i32,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BudgetBreakdownLine {
    pub label: String,
    pub value: i32,
    pub percent: u8,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BudgetResult {
    pub monthly_total: i32,
    pub yearly_total: i32,
    pub breakdown: Vec<BudgetBreakdownLine>,
}

/// Калькулятор бюджета на жизнь и обучение (без ИИ, чистая арифметика).
/// Обучение (tuition) считается годовой суммой, остальные статьи - ежемесячными.
pub struct BudgetService;

impl BudgetService {
    pub fn calc(input: &BudgetInput) -> BudgetResult {
        let monthly_other = input.rent + input.food + input.transport + input.other;
        let tuition_per_month = input.tuition / 12;
        let monthly_total = monthly_other + tuition_per_month;
        let yearly_total = monthly_other * 12 + input.tuition;

        let lines = [
            ("Жильё", input.rent),
            ("Еда", input.food),
            ("Транспорт", input.transport),
            ("Обучение (в месяц)", tuition_per_month),
            ("Прочее", input.other),
        ];

        let breakdown = lines
            .into_iter()
            .map(|(label, value)| BudgetBreakdownLine {
                label: label.to_string(),
                value,
                percent: percent_of(value, monthly_total),
            })
            .collect();

        BudgetResult {
            monthly_total,
            yearly_total,
            breakdown,
        }
    }
}

fn percent_of(value: i32, total: i32) -> u8 {
    if total <= 0 {
        0
    } else {
        ((value as f64 / total as f64) * 100.0).round().clamp(0.0, 100.0) as u8
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calculates_monthly_and_yearly_totals() {
        let input = BudgetInput {
            rent: 400,
            food: 200,
            transport: 50,
            tuition: 1200,
            other: 50,
        };
        let result = BudgetService::calc(&input);
        assert_eq!(result.monthly_total, 400 + 200 + 50 + 100 + 50);
        assert_eq!(result.yearly_total, (400 + 200 + 50 + 50) * 12 + 1200);
    }

    #[test]
    fn breakdown_percentages_are_consistent() {
        let input = BudgetInput {
            rent: 500,
            food: 0,
            transport: 0,
            tuition: 0,
            other: 500,
        };
        let result = BudgetService::calc(&input);
        let rent_line = result.breakdown.iter().find(|l| l.label == "Жильё").unwrap();
        assert_eq!(rent_line.percent, 50);
    }

    #[test]
    fn zero_budget_has_zero_percentages() {
        let input = BudgetInput { rent: 0, food: 0, transport: 0, tuition: 0, other: 0 };
        let result = BudgetService::calc(&input);
        assert!(result.breakdown.iter().all(|l| l.percent == 0));
    }
}
