use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use uuid::Uuid;

use crate::error::AppError;
use crate::services::auth_service::Claims;
use crate::state::AppState;

/// Извлекает авторизованного пользователя из заголовка `Authorization: Bearer <jwt>`.
/// При отсутствии или невалидности токена возвращает 401.
pub struct AuthUser {
    pub user_id: Uuid,
    pub email: String,
}

#[axum::async_trait]
impl FromRequestParts<AppState> for AuthUser {
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &AppState) -> Result<Self, Self::Rejection> {
        let header = parts
            .headers
            .get(axum::http::header::AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .ok_or(AppError::Unauthorized)?;

        let token = header.strip_prefix("Bearer ").ok_or(AppError::Unauthorized)?;
        let claims: Claims = state.auth_service.verify_token(token)?;
        let user_id = Uuid::parse_str(&claims.sub).map_err(|_| AppError::Unauthorized)?;

        // Проверяем, что пользователь из токена всё ещё существует (не удалён).
        let user = state.users.find_by_id(user_id).await?.ok_or(AppError::Unauthorized)?;

        Ok(AuthUser { user_id: user.id, email: user.email })
    }
}
