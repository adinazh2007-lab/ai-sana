use std::sync::Arc;

use crate::domain::{ChanceLevel, ChanceResult, Country, StudentProfile};
use crate::repositories::{CountryRepository, UniversityRepository};

/// Веса формулы скоринга шансов. Сумма равна 1.0, подобраны вручную для демо-проекта
/// (документируется в docs/ARCHITECTURE.md). Результат детерминированный - без LLM,
/// поэтому цифрам можно верить и пересчёт на лету не требует сетевых запросов.
const WEIGHT_GPA: f64 = 0.4;
const WEIGHT_IELTS: f64 = 0.35;
const WEIGHT_BUDGET: f64 = 0.25;

#[derive(Debug, Clone, Copy)]
struct CountryRequirement {
    required_gpa: f64,
    required_ielts: f64,
}

/// Классический алгоритм оценки шансов на поступление (без LLM).
/// Берёт средние требования вузов страны и сравнивает их с анкетой абитуриента.
pub struct ChanceService {
    countries: Arc<dyn CountryRepository>,
    universities: Arc<dyn UniversityRepository>,
}

impl ChanceService {
    pub fn new(countries: Arc<dyn CountryRepository>, universities: Arc<dyn UniversityRepository>) -> Self {
        Self { countries, universities }
    }

    pub async fn chances_for_study_countries(
        &self,
        profile: &StudentProfile,
    ) -> Result<Vec<ChanceResult>, sqlx::Error> {
        let countries = self
            .countries
            .list(Some(crate::domain::Mode::Study))
            .await?;

        let mut results = Vec::with_capacity(countries.len());
        for country in &countries {
            let unis = self.universities.list_by_country(&country.slug).await?;
            let requirement = average_requirement(&unis);
            results.push(self.score_country(country, &requirement, profile));
        }

        results.sort_by(|a, b| b.percent.cmp(&a.percent));
        Ok(results)
    }

    fn score_country(
        &self,
        country: &Country,
        requirement: &CountryRequirement,
        profile: &StudentProfile,
    ) -> ChanceResult {
        let gpa_factor = ratio(profile.gpa, requirement.required_gpa);
        let ielts_factor = ratio(profile.ielts, requirement.required_ielts);
        let budget_factor = ratio(profile.budget_usd as f64, country.avg_monthly_cost_usd as f64);

        let score = WEIGHT_GPA * gpa_factor + WEIGHT_IELTS * ielts_factor + WEIGHT_BUDGET * budget_factor;
        let percent = (score * 100.0).round().clamp(0.0, 100.0) as u8;
        let level = ChanceLevel::from_percent(percent);

        let mut tips = Vec::new();
        if gpa_factor < 0.8 {
            tips.push("Подтянуть GPA".to_string());
        }
        if ielts_factor < 0.8 {
            tips.push("Подтянуть IELTS".to_string());
        }
        if budget_factor < 0.8 {
            tips.push("Увеличить бюджет или найти стипендию".to_string());
        }
        if tips.is_empty() {
            tips.push("Профиль сильный, можно подавать документы".to_string());
        }

        ChanceResult {
            country_slug: country.slug.clone(),
            country_name: country.name.clone(),
            percent,
            level,
            improve_tips: tips,
        }
    }
}

fn average_requirement(unis: &[crate::domain::University]) -> CountryRequirement {
    if unis.is_empty() {
        // Нет данных по вузам - используем нейтральные ориентиры, чтобы не обрушить скоринг.
        return CountryRequirement {
            required_gpa: 3.0,
            required_ielts: 6.0,
        };
    }
    let count = unis.len() as f64;
    let required_gpa = unis.iter().map(|u| u.min_gpa).sum::<f64>() / count;
    let required_ielts = unis.iter().map(|u| u.min_ielts).sum::<f64>() / count;
    CountryRequirement { required_gpa, required_ielts }
}

/// Отношение фактического значения к требуемому, ограниченное диапазоном [0, 1].
/// Если требование равно 0, считаем условие выполненным полностью.
fn ratio(actual: f64, required: f64) -> f64 {
    if required <= 0.0 {
        1.0
    } else {
        (actual / required).clamp(0.0, 1.0)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ratio_caps_at_one() {
        assert_eq!(ratio(4.0, 3.0), 1.0);
        assert_eq!(ratio(0.0, 3.0), 0.0);
        assert!((ratio(1.5, 3.0) - 0.5).abs() < 1e-9);
    }

    #[test]
    fn ratio_handles_zero_requirement() {
        assert_eq!(ratio(0.0, 0.0), 1.0);
    }

    #[test]
    fn chance_level_thresholds() {
        assert_eq!(ChanceLevel::from_percent(85), ChanceLevel::High);
        assert_eq!(ChanceLevel::from_percent(70), ChanceLevel::High);
        assert_eq!(ChanceLevel::from_percent(55), ChanceLevel::Medium);
        assert_eq!(ChanceLevel::from_percent(40), ChanceLevel::Medium);
        assert_eq!(ChanceLevel::from_percent(20), ChanceLevel::Low);
    }
}
