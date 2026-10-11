use async_trait::async_trait;

use crate::error::AppError;

/// Запрос на завершение (completion) к провайдеру ИИ.
/// `mock_response` - заранее собранный валидный JSON-ответ, который использует
/// MockProvider вместо реального вызова API (так весь поток работает без ключа).
#[derive(Debug, Clone)]
pub struct CompletionRequest {
    pub system_prompt: String,
    pub user_prompt: String,
    pub mock_response: String,
}

/// Общий интерфейс LLM-провайдера. Конкретная реализация выбирается
/// переменной окружения `LLM_PROVIDER` (см. config.rs и ai/mod.rs::build_provider).
#[async_trait]
pub trait LlmProvider: Send + Sync {
    fn name(&self) -> &'static str;
    async fn complete(&self, req: CompletionRequest) -> Result<String, AppError>;
}
