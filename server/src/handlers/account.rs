use axum::extract::{Query, State};
use axum::http::StatusCode;
use axum::Json;
use serde::{Deserialize, Serialize};

use uuid::Uuid;

use super::extractors::AuthUser;
use crate::error::AppResult;
use crate::repositories::saved_repo::SavedItem;
use crate::repositories::search_history_repo::SearchHistoryEntry;
use crate::state::AppState;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MeResponse {
    pub user_id: String,
    pub email: String,
}

pub async fn me(user: AuthUser) -> Json<MeResponse> {
    Json(MeResponse { user_id: user.user_id.to_string(), email: user.email })
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveRequest {
    pub item_type: String,
    pub item_ref: String,
}

pub async fn list_saved(user: AuthUser, State(state): State<AppState>) -> AppResult<Json<Vec<SavedItem>>> {
    let items = state.saved_items.list(user.user_id).await?;
    Ok(Json(items))
}

pub async fn add_saved(
    user: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<SaveRequest>,
) -> AppResult<(StatusCode, Json<SavedItem>)> {
    let item = state.saved_items.add(user.user_id, &req.item_type, &req.item_ref).await?;
    Ok((StatusCode::CREATED, Json(item)))
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemoveSavedQuery {
    pub item_type: String,
    pub item_ref: String,
}

pub async fn remove_saved(
    user: AuthUser,
    State(state): State<AppState>,
    Query(q): Query<RemoveSavedQuery>,
) -> AppResult<StatusCode> {
    state.saved_items.remove(user.user_id, &q.item_type, &q.item_ref).await?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn list_history(user: AuthUser, State(state): State<AppState>) -> AppResult<Json<Vec<SearchHistoryEntry>>> {
    let items = state.search_history.list_for_user(user.user_id, 50).await?;
    Ok(Json(items))
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecordHistoryRequest {
    pub query_type: String,
    pub query_payload: serde_json::Value,
}

/// Записывает запрос пользователя в историю (анкета шансов, поиск поездки и т.п.),
/// чтобы раздел "История" на фронтенде мог её показать.
pub async fn record_history(
    user: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<RecordHistoryRequest>,
) -> AppResult<StatusCode> {
    state
        .search_history
        .record(Some(user.user_id), &req.query_type, req.query_payload)
        .await?;
    Ok(StatusCode::CREATED)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanProgressRequest {
    pub plan_item_id: Uuid,
    pub done: bool,
}

/// Отмечает/снимает чекбокс пункта плана подготовки (страница "План").
pub async fn update_plan_progress(
    user: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<PlanProgressRequest>,
) -> AppResult<StatusCode> {
    state.plan_progress.set_done(user.user_id, req.plan_item_id, req.done).await?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn list_plan_progress(user: AuthUser, State(state): State<AppState>) -> AppResult<Json<Vec<Uuid>>> {
    let ids = state.plan_progress.list_done_ids(user.user_id).await?;
    Ok(Json(ids))
}
