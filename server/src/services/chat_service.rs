use std::sync::Arc;

use serde::{Deserialize, Serialize};

use crate::ai::{prompts, CompletionRequest, LlmProvider, RagService};
use crate::domain::recommendation::AiSource;
use crate::error::AppError;
use crate::repositories::CountryRepository;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ChatRole {
    User,
    Assistant,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatMessage {
    pub role: ChatRole,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatInput {
    pub message: String,
    #[serde(default)]
    pub history: Vec<ChatMessage>,
    #[serde(default)]
    pub profile_hint: Option<String>,
}

/// Чат-советник: собирает контекст из RAG и анкеты пользователя, запрашивает у LLM
/// связный ответ (без строгого JSON - это свободный текст), затем вызывающий код
/// (handlers/chat.rs) стримит его по словам через SSE.
pub struct ChatService {
    countries: Arc<dyn CountryRepository>,
    rag: Arc<RagService>,
    provider: Arc<dyn LlmProvider>,
}

impl ChatService {
    pub fn new(countries: Arc<dyn CountryRepository>, rag: Arc<RagService>, provider: Arc<dyn LlmProvider>) -> Self {
        Self { countries, rag, provider }
    }

    pub async fn answer(&self, input: &ChatInput) -> Result<(String, AiSource), AppError> {
        let all_countries = self.countries.list(None).await?;
        let slugs: Vec<String> = all_countries.iter().map(|c| c.slug.clone()).collect();
        let rag_context = self.rag.facts_for_study_countries(&slugs).await?;

        let history_text = if input.history.is_empty() {
            "(это первое сообщение в диалоге)".to_string()
        } else {
            input
                .history
                .iter()
                .map(|m| {
                    let role = match m.role {
                        ChatRole::User => "Пользователь",
                        ChatRole::Assistant => "Советник",
                    };
                    format!("{role}: {}", m.content)
                })
                .collect::<Vec<_>>()
                .join("\n")
        };

        let profile_hint = input.profile_hint.clone().unwrap_or_else(|| "не указана".to_string());
        let (system, user) = prompts::chat_prompt(&rag_context.text, &profile_hint, &history_text, &input.message);

        let mock_reply = mock_reply_for(&input.message);
        let request = CompletionRequest {
            system_prompt: system,
            user_prompt: user,
            mock_response: mock_reply.clone(),
            json_mode: false,
        };

        match self.provider.complete(request).await {
            Ok(text) if !text.trim().is_empty() => Ok((text, AiSource::Ai)),
            _ => Ok((
                "Пока не получилось получить ответ ИИ. Попробуй переформулировать вопрос или проверь официальные сайты university-grants.org и посольств.".to_string(),
                AiSource::Fallback,
            )),
        }
    }
}

fn mock_reply_for(question: &str) -> String {
    format!(
        "Это демо-ответ ИИ-советника (MockProvider, без реального ключа API). \
         Ты спросил: \"{question}\". На основе базы проекта: учти бюджет, язык обучения и \
         требования по GPA/IELTS для выбранной страны. Уточни страну или бюджет, и я дам более \
         предметный совет. Не забывай проверять важные детали на официальных сайтах."
    )
}
