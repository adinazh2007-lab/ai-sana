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
            Arc::new(OpenAiProvider::new(key, config.openai_model.clone(), config.openai_base_url.clone()))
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
            json_mode: true,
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

#[cfg(test)]
mod tests {
    use std::sync::atomic::{AtomicU32, Ordering};

    use async_trait::async_trait;
    use serde::Deserialize;

    use super::*;

    #[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
    struct Sample {
        value: u32,
    }

    /// Провайдер-заглушка для тестов: отдаёт заранее заданные ответы по очереди,
    /// чтобы проверить повтор попытки и fallback у `complete_json`.
    struct ScriptedProvider {
        responses: Vec<&'static str>,
        calls: AtomicU32,
    }

    #[async_trait]
    impl LlmProvider for ScriptedProvider {
        fn name(&self) -> &'static str {
            "scripted"
        }

        async fn complete(&self, _req: CompletionRequest) -> Result<String, crate::error::AppError> {
            let idx = self.calls.fetch_add(1, Ordering::SeqCst) as usize;
            Ok(self.responses.get(idx).copied().unwrap_or("").to_string())
        }
    }

    #[test]
    fn parse_json_loose_strips_markdown_fence() {
        let raw = "```json\n{\"value\": 42}\n```";
        let parsed: Sample = parse_json_loose(raw).expect("should parse");
        assert_eq!(parsed, Sample { value: 42 });
    }

    #[test]
    fn parse_json_loose_parses_plain_json() {
        let parsed: Sample = parse_json_loose("{\"value\": 7}").expect("should parse");
        assert_eq!(parsed, Sample { value: 7 });
    }

    #[test]
    fn parse_json_loose_rejects_garbage() {
        let result: Result<Sample, _> = parse_json_loose("не json вообще");
        assert!(result.is_err());
    }

    #[tokio::test]
    async fn complete_json_returns_ai_source_on_valid_response() {
        let provider = ScriptedProvider {
            responses: vec!["{\"value\": 10}"],
            calls: AtomicU32::new(0),
        };
        let fallback = Sample { value: 0 };
        let (value, source) = complete_json(&provider, "sys".into(), "user".into(), fallback).await;
        assert_eq!(value, Sample { value: 10 });
        assert_eq!(source, AiSource::Ai);
    }

    #[tokio::test]
    async fn complete_json_retries_once_then_succeeds() {
        let provider = ScriptedProvider {
            responses: vec!["это не JSON", "{\"value\": 5}"],
            calls: AtomicU32::new(0),
        };
        let fallback = Sample { value: 0 };
        let (value, source) = complete_json(&provider, "sys".into(), "user".into(), fallback).await;
        assert_eq!(value, Sample { value: 5 });
        assert_eq!(source, AiSource::Ai);
    }

    #[tokio::test]
    async fn complete_json_falls_back_after_two_bad_responses() {
        let provider = ScriptedProvider {
            responses: vec!["плохой json 1", "плохой json 2"],
            calls: AtomicU32::new(0),
        };
        let fallback = Sample { value: 99 };
        let (value, source) =
            complete_json(&provider, "sys".into(), "user".into(), fallback.clone()).await;
        assert_eq!(value, fallback);
        assert_eq!(source, AiSource::Fallback);
    }
}
