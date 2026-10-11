use axum::extract::{Query, State};
use axum::Json;
use serde::Deserialize;

use crate::domain::Scholarship;
use crate::error::AppResult;
use crate::state::AppState;

#[derive(Debug, Deserialize)]
pub struct ListQuery {
    pub country: Option<String>,
    pub english: Option<bool>,
}

pub async fn list_scholarships(
    State(state): State<AppState>,
    Query(q): Query<ListQuery>,
) -> AppResult<Json<Vec<Scholarship>>> {
    let items = state.scholarships.list(q.country.as_deref(), q.english).await?;
    Ok(Json(items))
}
