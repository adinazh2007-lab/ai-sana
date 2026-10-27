use axum::extract::{Path, Query, State};
use axum::Json;
use serde::Deserialize;

use crate::domain::{Country, Mode};
use crate::error::{AppError, AppResult};
use crate::state::AppState;

#[derive(Debug, Deserialize)]
pub struct ListCountriesQuery {
    pub mode: Option<String>,
}

pub async fn list_countries(
    State(state): State<AppState>,
    Query(q): Query<ListCountriesQuery>,
) -> AppResult<Json<Vec<Country>>> {
    let mode = match q.mode.as_deref() {
        Some("study") => Some(Mode::Study),
        Some("travel") => Some(Mode::Travel),
        Some(other) => return Err(AppError::Validation(format!("неизвестный режим: {other}"))),
        None => None,
    };
    let countries = state.countries.list(mode).await?;
    Ok(Json(countries))
}

pub async fn get_country(State(state): State<AppState>, Path(slug): Path<String>) -> AppResult<Json<Country>> {
    let country = state
        .countries
        .get_by_slug(&slug)
        .await?
        .ok_or_else(|| AppError::NotFound(format!("страна {slug} не найдена")))?;
    Ok(Json(country))
}
