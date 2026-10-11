use async_trait::async_trait;

use super::provider::{CompletionRequest, LlmProvider};
use crate::error::AppError;

/// Заглушка LLM-провайдера: возвращает заранее подготовленный валидный JSON
/// без реального вызова внешнего API. Используется, когда LLM_PROVIDER=mock
/// или когда ключ реального провайдера не задан (см. config.rs).
pub struct MockProvider;

#[async_trait]
impl LlmProvider for MockProvider {
    fn name(&self) -> &'static str {
        "mock"
    }

    async fn complete(&self, req: CompletionRequest) -> Result<String, AppError> {
        Ok(req.mock_response)
    }
}
