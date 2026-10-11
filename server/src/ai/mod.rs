pub mod claude_provider;
pub mod mock_provider;
pub mod openai_provider;
pub mod prompts;
pub mod provider;
pub mod rag;

use std::sync::Arc;

use serde::{de::DeserializeOwned, Serialize};

pub use claude_provider::ClaudeProvider;
pub use mock_provider::MockProvider;
pub use openai_provider::OpenAiProvider;
pub use provider::{CompletionRequest, LlmProvider};
pub use rag::RagService;

use crate::config::{AppConfig, LlmProviderKind};
use crate::domain::recommendation::AiSource;

/// Строит провайдера ИИ по конфигурации (см. правило: без ключа - MockProvider).
pub fn build_provider(config: &AppConfig) -> Arc<dyn LlmProvider> {
    match config.llm_provider {
        LlmProviderKind::Claude => {
            let key = config.anthropic_api_key.clone().unwrap_or_default();
            Arc::new(ClaudeProvider::new(key, config.anthropic_model.clone()))
        }
        LlmProviderKind::OpenAi => {
            let key = config.openai_api_key.clone().unwrap_or_default();
            Arc::new(OpenAiProvider::new(key, config.openai_model.clone()))
        }
        LlmProviderKind::Mock => Arc::new(MockProvider),
    }
}

/// Запрашивает у провайдера JSON-ответ по заданной схеме `T`, с одной повторной попыткой
/// при невалидном JSON, и жёстким fallback-шаблоном, если обе попытки не удались.
/// Возвращает разобранное значение и источник (Ai/Fallback) для отображения на фронтенде.
pub async fn complete_json<T>(
    provider: &dyn LlmProvider,
    system_prompt: String,
    user_prompt: String,
    fallback: T,
) -> (T, AiSource)
where
    T: DeserializeOwned + Serialize + Clone,
{
    let mock_response = serde_json::to_string(&fallback).unwrap_or_else(|_| "{}".to_string());

    for attempt in 0..2 {
        let req = CompletionRequest {
            system_prompt: system_prompt.clone(),
            user_prompt: user_prompt.clone(),
            mock_response: mock_response.clone(),
        };

        match provider.complete(req).await {
            Ok(raw) => match parse_json_loose::<T>(&raw) {
                Ok(value) => return (value, AiSource::Ai),
                Err(err) => {
                    tracing::warn!(attempt, error = %err, "не удалось разобрать JSON от LLM");
                }
            },
            Err(err) => {
                tracing::warn!(attempt, error = %err, "провайдер ИИ вернул ошибку");
            }
        }
    }

    tracing::warn!("используется шаблонный fallback-ответ вместо ответа ИИ");
    (fallback, AiSource::Fallback)
}

/// LLM иногда оборачивает JSON в markdown-блок ```json ... ``` несмотря на инструкцию -
/// на всякий случай вырезаем такие обёртки перед разбором.
fn parse_json_loose<T: DeserializeOwned>(raw: &str) -> Result<T, serde_json::Error> {
    let trimmed = raw.trim();
    let cleaned = trimmed
        .strip_prefix("```json")
        .or_else(|| trimmed.strip_prefix("```"))
        .unwrap_or(trimmed);
    let cleaned = cleaned.strip_suffix("```").unwrap_or(cleaned).trim();
    serde_json::from_str(cleaned)
}
