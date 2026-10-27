use std::sync::Arc;

use chrono::Utc;
use serde::{Deserialize, Serialize};

use crate::ai::{self, prompts, LlmProvider, RagService};
use crate::domain::{RecommendationReason, StudentProfile};
use crate::services::chance_service::ChanceService;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RecommendItemLlm {
    country_slug: String,
    country_name: String,
    match_percent: u8,
    reasons: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct RecommendLlmResponse {
    items: Vec<RecommendItemLlm>,
}

/// Подбор топ-3 стран с объяснением "почему". Использует ChanceService для
/// детерминированного рейтинга (чтобы совпадать с виджетом шансов на той же странице)
/// и LLM + RAG только для текстовых причин.
pub struct AdvisorService {
    chance_service: Arc<ChanceService>,
    rag: Arc<RagService>,
    provider: Arc<dyn LlmProvider>,
}

impl AdvisorService {
    pub fn new(chance_service: Arc<ChanceService>, rag: Arc<RagService>, provider: Arc<dyn LlmProvider>) -> Self {
        Self { chance_service, rag, provider }
    }

    pub async fn recommend_top3(
        &self,
        profile: &StudentProfile,
    ) -> Result<Vec<RecommendationReason>, sqlx::Error> {
        let chances = self.chance_service.chances_for_study_countries(profile).await?;
        let top3 = chances.into_iter().take(3).collect::<Vec<_>>();
        let slugs: Vec<String> = top3.iter().map(|c| c.country_slug.clone()).collect();

        let rag_context = self.rag.facts_for_study_countries(&slugs).await?;
        let (system, user) = prompts::recommend_prompt(profile, &rag_context.text);

        let fallback = RecommendLlmResponse {
            items: top3
                .iter()
                .map(|c| RecommendItemLlm {
                    country_slug: c.country_slug.clone(),
                    country_name: c.country_name.clone(),
                    match_percent: c.percent,
                    reasons: vec![
                        format!("Шанс поступления оценён как {}", badge_text(c.percent)),
                        "Учитывает GPA, IELTS и бюджет из анкеты".to_string(),
                        "Подробности смотри в карточках вузов и стипендий ниже".to_string(),
                    ],
                })
                .collect(),
        };

        let (parsed, source) = ai::complete_json(self.provider.as_ref(), system, user, fallback).await;

        let now = Utc::now();
        let results = top3
            .iter()
            .map(|chance| {
                let llm_item = parsed.items.iter().find(|i| i.country_slug == chance.country_slug);
                RecommendationReason {
                    country_slug: chance.country_slug.clone(),
                    country_name: chance.country_name.clone(),
                    // Берём процент из детерминированного ChanceService, чтобы он совпадал
                    // с полосой/бейджем на этой же странице - решение описано в ARCHITECTURE.md.
                    match_percent: chance.percent,
                    reasons: llm_item
                        .map(|i| i.reasons.clone())
                        .unwrap_or_else(|| vec!["Нет данных от ИИ".to_string()]),
                    source,
                    generated_at: now,
                }
            })
            .collect();

        Ok(results)
    }
}

fn badge_text(percent: u8) -> &'static str {
    match percent {
        70..=100 => "высокий",
        40..=69 => "средний",
        _ => "низкий",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Промпт (ai/prompts.rs) требует от LLM camelCase-ключи - эта схема должна
    /// их принимать, иначе реальный ответ Claude/OpenAI/Gemini не разберётся
    /// (с MockProvider это не ловится, так как он просто эхо-ит наш же fallback).
    #[test]
    fn recommend_schema_parses_camel_case_from_prompt() {
        let raw = r#"{"items":[{"countrySlug":"germany","countryName":"Германия","matchPercent":90,"reasons":["a","b","c"]}]}"#;
        let parsed: RecommendLlmResponse = serde_json::from_str(raw).expect("должно разобраться");
        assert_eq!(parsed.items[0].country_slug, "germany");
        assert_eq!(parsed.items[0].match_percent, 90);
    }
}
