use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;

/// Единая ошибка приложения. Каждый вариант отвечает за свой HTTP-статус
/// и человекочитаемое сообщение, которое уходит на фронтенд.
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("ресурс не найден: {0}")]
    NotFound(String),

    #[error("некорректные данные: {0}")]
    Validation(String),

    #[error("не авторизован")]
    Unauthorized,

    #[error("слишком много запросов, попробуйте позже")]
    RateLimited,

    #[error("ошибка базы данных")]
    Database(#[from] sqlx::Error),

    #[error("ошибка провайдера ИИ: {0}")]
    Ai(String),

    #[error("внутренняя ошибка сервера")]
    Internal(#[from] anyhow::Error),
}

#[derive(Serialize)]
struct ErrorBody {
    error: &'static str,
    message: String,
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, code) = match &self {
            AppError::NotFound(_) => (StatusCode::NOT_FOUND, "not_found"),
            AppError::Validation(_) => (StatusCode::BAD_REQUEST, "validation_error"),
            AppError::Unauthorized => (StatusCode::UNAUTHORIZED, "unauthorized"),
            AppError::RateLimited => (StatusCode::TOO_MANY_REQUESTS, "rate_limited"),
            AppError::Database(err) => {
                tracing::error!(error = %err, "database error");
                (StatusCode::INTERNAL_SERVER_ERROR, "database_error")
            }
            AppError::Ai(_) => (StatusCode::SERVICE_UNAVAILABLE, "ai_error"),
            AppError::Internal(err) => {
                tracing::error!(error = %err, "internal error");
                (StatusCode::INTERNAL_SERVER_ERROR, "internal_error")
            }
        };

        let message = self.to_string();
        (status, Json(ErrorBody { error: code, message })).into_response()
    }
}

pub type AppResult<T> = Result<T, AppError>;
