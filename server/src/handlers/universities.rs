use axum::extract::{Query, State};
use axum::Json;
use serde::Deserialize;

use crate::domain::University;
use crate::error::AppResult;
use crate::state::AppState;

#[derive(Debug, Deserialize)]
pub struct ListQuery {
    pub country: Option<String>,
    pub english: Option<bool>,
}

pub async fn list_universities(
    State(state): State<AppState>,
    Query(q): Query<ListQuery>,
) -> AppResult<Json<Vec<University>>> {
    let items = state.universities.list(q.country.as_deref(), q.english).await?;
    Ok(Json(items))
}
