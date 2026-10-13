use std::time::Duration;

use async_trait::async_trait;
use serde::{Deserialize, Serialize};

use super::provider::{CompletionRequest, LlmProvider};
use crate::error::AppError;

/// На каждую попытку отводим не более 20 секунд: в complete_json их до двух,
/// плюс время на RAG - общий таймаут роутера (router.rs) рассчитан с запасом,
/// чтобы запрос не обрывался раньше, чем сработает fallback на шаблонный ответ.
const REQUEST_TIMEOUT: Duration = Duration::from_secs(20);

/// Провайдер на базе Anthropic Claude Messages API.
/// Ключ и модель берутся из переменных окружения (ANTHROPIC_API_KEY, ANTHROPIC_MODEL).
pub struct ClaudeProvider {
    client: reqwest::Client,
    api_key: String,
    model: String,
}

impl ClaudeProvider {
    pub fn new(api_key: String, model: String) -> Self {
        let client = reqwest::Client::builder()
            .timeout(REQUEST_TIMEOUT)
            .build()
            .unwrap_or_else(|_| reqwest::Client::new());
        Self { client, api_key, model }
    }
}

#[derive(Serialize)]
struct ClaudeMessage<'a> {
    role: &'a str,
    content: &'a str,
}

#[derive(Serialize)]
struct ClaudeRequest<'a> {
    model: &'a str,
    max_tokens: u32,
    system: &'a str,
    messages: Vec<ClaudeMessage<'a>>,
}

#[derive(Deserialize)]
struct ClaudeContentBlock {
    #[serde(default)]
    text: String,
}

#[derive(Deserialize)]
struct ClaudeResponse {
    #[serde(default)]
    content: Vec<ClaudeContentBlock>,
}

#[async_trait]
impl LlmProvider for ClaudeProvider {
    fn name(&self) -> &'static str {
        "claude"
    }

    async fn complete(&self, req: CompletionRequest) -> Result<String, AppError> {
        let body = ClaudeRequest {
            model: &self.model,
            max_tokens: 1536,
            system: &req.system_prompt,
            messages: vec![ClaudeMessage {
                role: "user",
                content: &req.user_prompt,
            }],
        };

        let response = self
            .client
            .post("https://api.anthropic.com/v1/messages")
            .header("x-api-key", &self.api_key)
            .header("anthropic-version", "2023-06-01")
            .json(&body)
            .send()
            .await
            .map_err(|e| AppError::Ai(format!("сеть: {e}")))?;

        if !response.status().is_success() {
            let status = response.status();
            let text = response.text().await.unwrap_or_default();
            return Err(AppError::Ai(format!("Claude API ответил {status}: {text}")));
        }

        let parsed: ClaudeResponse = response
            .json()
            .await
            .map_err(|e| AppError::Ai(format!("не удалось разобрать ответ Claude: {e}")))?;

        Ok(parsed
            .content
            .into_iter()
            .map(|b| b.text)
            .collect::<Vec<_>>()
            .join(""))
    }
}
