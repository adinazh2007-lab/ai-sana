use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Пункт плана подготовки (6-12 месяцев), генерируется PlanService через LLM
/// с fallback на шаблонный план. Прогресс (done) хранится на фронтенде/в plan_progress.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanItem {
    pub id: Uuid,
    pub stage: String,
    pub title: String,
    pub description: String,
    pub done: bool,
    pub month_from: u8,
    pub month_to: u8,
}

impl PlanItem {
    pub fn new(stage: &str, title: &str, description: &str, month_from: u8, month_to: u8) -> Self {
        Self {
            id: Uuid::new_v4(),
            stage: stage.to_string(),
            title: title.to_string(),
            description: description.to_string(),
            done: false,
            month_from,
            month_to,
        }
    }
}
