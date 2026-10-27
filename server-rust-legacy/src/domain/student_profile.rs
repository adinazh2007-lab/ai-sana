use serde::{Deserialize, Serialize};
use validator::Validate;

/// Анкета абитуриента: вводится ползунками на странице "Подбор и шансы"
/// и используется ChanceService (скоринг) и AdvisorService (рекомендации + RAG/LLM).
#[derive(Debug, Clone, Serialize, Deserialize, Validate)]
#[serde(rename_all = "camelCase")]
pub struct StudentProfile {
    /// GPA по международной шкале 0.0-4.0 (как в требованиях университетов).
    #[validate(range(min = 0.0, max = 4.0, message = "GPA должен быть от 0 до 4.0"))]
    pub gpa: f64,
    #[validate(range(min = 0.0, max = 9.0, message = "IELTS должен быть от 0 до 9"))]
    pub ielts: f64,
    /// Бюджет в USD в месяц, которым располагает абитуриент (на жизнь и обучение).
    #[validate(range(min = 0, max = 10_000, message = "бюджет должен быть от 0 до 10000"))]
    pub budget_usd: i32,
    #[validate(length(min = 1, max = 100, message = "укажите направление обучения"))]
    pub field: String,
}

impl StudentProfile {
    pub fn gpa_normalized(&self) -> f64 {
        (self.gpa / 4.0).clamp(0.0, 1.0)
    }

    pub fn ielts_normalized(&self) -> f64 {
        (self.ielts / 9.0).clamp(0.0, 1.0)
    }
}
