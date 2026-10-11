use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

/// Уровень шансов на поступление, выводится как цветной бейдж на фронтенде.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ChanceLevel {
    High,
    Medium,
    Low,
}

impl ChanceLevel {
    /// Процент (0..=100) по шкале ChanceService -> уровень для бейджа.
    pub fn from_percent(percent: u8) -> Self {
        match percent {
            70..=100 => ChanceLevel::High,
            40..=69 => ChanceLevel::Medium,
            _ => ChanceLevel::Low,
        }
    }
}

/// Источник ответа: из базы данных (RAG без LLM), от ИИ, или шаблонный fallback
/// (если LLM недоступен или вернул невалидный JSON).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AiSource {
    Database,
    Ai,
    Fallback,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChanceResult {
    pub country_slug: String,
    pub country_name: String,
    pub percent: u8,
    pub level: ChanceLevel,
    pub improve_tips: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecommendationReason {
    pub country_slug: String,
    pub country_name: String,
    pub match_percent: u8,
    pub reasons: Vec<String>,
    pub source: AiSource,
    pub generated_at: DateTime<Utc>,
}
