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
    /// true для вызовов через `ai::complete_json` (рекомендации, план, сравнение,
    /// маршрут) - провайдер должен вернуть строго JSON. false для свободного
    /// текста (чат): если всё равно включить JSON-режим, модель оборачивает
    /// обычный ответ в произвольный JSON-объект вместо связного текста.
    pub json_mode: bool,
}

/// Общий интерфейс LLM-провайдера. Конкретная реализация выбирается
/// переменной окружения `LLM_PROVIDER` (см. config.rs и ai/mod.rs::build_provider).
#[async_trait]
pub trait LlmProvider: Send + Sync {
    fn name(&self) -> &'static str;
    async fn complete(&self, req: CompletionRequest) -> Result<String, AppError>;
}
