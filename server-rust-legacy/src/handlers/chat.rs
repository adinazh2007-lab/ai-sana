use std::time::Duration;

use axum::extract::State;
use axum::response::sse::{Event, KeepAlive, Sse};
use axum::response::IntoResponse;
use axum::Json;
use serde_json::json;

use crate::error::AppError;
use crate::services::ChatInput;
use crate::state::AppState;

/// Чат-советник со стримингом (SSE): отвечает по словам, чтобы на фронтенде
/// можно было показать "печать" ответа в реальном времени.
pub async fn chat_stream(
    State(state): State<AppState>,
    Json(input): Json<ChatInput>,
) -> Result<impl IntoResponse, AppError> {
    if input.message.trim().is_empty() {
        return Err(AppError::Validation("сообщение не может быть пустым".into()));
    }

    let (answer, source) = state.chat_service.answer(&input).await?;
    let words: Vec<String> = answer.split_whitespace().map(|w| w.to_string()).collect();

    let source_event = Event::default()
        .event("meta")
        .json_data(json!({ "source": source }))
        .unwrap_or_else(|_| Event::default().event("meta").data("{}"));

    let event_stream = async_stream::stream! {
        yield Ok::<Event, AppError>(source_event);
        for word in words {
            tokio::time::sleep(Duration::from_millis(35)).await;
            yield Ok::<Event, AppError>(Event::default().data(format!("{word} ")));
        }
        tokio::time::sleep(Duration::from_millis(35)).await;
        yield Ok::<Event, AppError>(Event::default().event("done").data("[DONE]"));
    };

    Ok(Sse::new(event_stream).keep_alive(KeepAlive::default()))
}
