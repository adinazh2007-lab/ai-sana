use axum::extract::{Path, Query, State};
use axum::Json;
use serde::{Deserialize, Serialize};

use super::validate_ext::validate;
use crate::domain::recommendation::AiSource;
use crate::domain::{any_demo, Attraction, AttractionCategory, Mode};
use crate::error::AppResult;
use crate::services::{TravelRecommendInput, TravelRecommendation};
use crate::state::AppState;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TravelRecommendResponse {
    pub items: Vec<TravelRecommendation>,
    pub is_demo_data: bool,
}

pub async fn travel_recommend(
    State(state): State<AppState>,
    Json(input): Json<TravelRecommendInput>,
) -> AppResult<Json<TravelRecommendResponse>> {
    validate(&input)?;
    let items = state.travel_service.recommend(&input).await?;
    let countries = state.countries.list(Some(Mode::Travel)).await?;
    Ok(Json(TravelRecommendResponse { is_demo_data: any_demo(&countries), items }))
}

#[derive(Debug, Deserialize)]
pub struct AttractionsQuery {
    pub category: Option<AttractionCategory>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AttractionsResponse {
    pub items: Vec<Attraction>,
    pub route_idea: String,
    pub source: AiSource,
    pub is_demo_data: bool,
}

pub async fn list_attractions(
    State(state): State<AppState>,
    Path(slug): Path<String>,
    Query(q): Query<AttractionsQuery>,
) -> AppResult<Json<AttractionsResponse>> {
    let items = state.attractions.list_by_country(&slug, q.category).await?;
    let (route_idea, source) = state.travel_service.route_idea(&slug).await?;
    let is_demo_data = any_demo(&items);
    Ok(Json(AttractionsResponse { items, route_idea, source, is_demo_data }))
}
