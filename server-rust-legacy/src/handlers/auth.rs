use axum::extract::State;
use axum::http::StatusCode;
use axum::Json;
use serde::{Deserialize, Serialize};
use validator::Validate;

use super::validate_ext::validate;
use crate::error::{AppError, AppResult};
use crate::state::AppState;

#[derive(Debug, Deserialize, Validate)]
pub struct RegisterRequest {
    #[validate(email(message = "некорректный email"))]
    pub email: String,
    #[validate(length(min = 6, message = "пароль должен быть не короче 6 символов"))]
    pub password: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthResponse {
    pub token: String,
    pub email: String,
}

pub async fn register(
    State(state): State<AppState>,
    Json(req): Json<RegisterRequest>,
) -> AppResult<(StatusCode, Json<AuthResponse>)> {
    validate(&req)?;

    if state.users.find_by_email(&req.email).await?.is_some() {
        return Err(AppError::Validation("пользователь с таким email уже существует".into()));
    }

    let hash = state.auth_service.hash_password(&req.password)?;
    let user = state.users.create(&req.email, &hash).await?;
    let token = state.auth_service.issue_token(user.id, &user.email)?;

    Ok((StatusCode::CREATED, Json(AuthResponse { token, email: user.email })))
}

#[derive(Debug, Deserialize, Validate)]
pub struct LoginRequest {
    #[validate(email(message = "некорректный email"))]
    pub email: String,
    #[validate(length(min = 1, message = "введите пароль"))]
    pub password: String,
}

pub async fn login(State(state): State<AppState>, Json(req): Json<LoginRequest>) -> AppResult<Json<AuthResponse>> {
    validate(&req)?;

    let user = state
        .users
        .find_by_email(&req.email)
        .await?
        .ok_or(AppError::Unauthorized)?;

    if !state.auth_service.verify_password(&req.password, &user.password_hash) {
        return Err(AppError::Unauthorized);
    }

    let token = state.auth_service.issue_token(user.id, &user.email)?;
    Ok(Json(AuthResponse { token, email: user.email }))
}
