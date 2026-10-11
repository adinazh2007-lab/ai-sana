use axum::extract::State;
use axum::Json;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

use super::validate_ext::validate;
use crate::domain::recommendation::AiSource;
use crate::domain::{any_demo, ChanceResult, Country, Mode, RecommendationReason, StudentProfile};
use crate::error::AppResult;
use crate::services::compare_service::CompareRow;
use crate::state::AppState;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChancesResponse {
    pub results: Vec<ChanceResult>,
    pub is_demo_data: bool,
}

pub async fn study_chances(
    State(state): State<AppState>,
    Json(profile): Json<StudentProfile>,
) -> AppResult<Json<ChancesResponse>> {
    validate(&profile)?;
    let results = state.chance_service.chances_for_study_countries(&profile).await?;
    let countries = state.countries.list(Some(Mode::Study)).await?;
    Ok(Json(ChancesResponse { is_demo_data: any_demo(&countries), results }))
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecommendResponse {
    pub items: Vec<RecommendationReason>,
    pub is_demo_data: bool,
}

pub async fn study_recommend(
    State(state): State<AppState>,
    Json(profile): Json<StudentProfile>,
) -> AppResult<Json<RecommendResponse>> {
    validate(&profile)?;
    let items = state.advisor_service.recommend_top3(&profile).await?;
    let countries = state.countries.list(Some(Mode::Study)).await?;
    Ok(Json(RecommendResponse { is_demo_data: any_demo(&countries), items }))
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanRequest {
    pub country_slug: String,
    pub gpa: f64,
    pub ielts: f64,
    pub budget_usd: i32,
    pub field: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanResponse {
    pub country_slug: String,
    pub items: Vec<crate::domain::PlanItem>,
    pub source: AiSource,
    pub generated_at: DateTime<Utc>,
    pub is_demo_data: bool,
}

pub async fn study_plan(
    State(state): State<AppState>,
    Json(req): Json<PlanRequest>,
) -> AppResult<Json<PlanResponse>> {
    let profile = StudentProfile {
        gpa: req.gpa,
        ielts: req.ielts,
        budget_usd: req.budget_usd,
        field: req.field,
    };
    validate(&profile)?;

    let result = state.plan_service.build_plan(&req.country_slug, &profile).await?;
    Ok(Json(PlanResponse {
        country_slug: req.country_slug,
        items: result.items,
        source: result.source,
        generated_at: Utc::now(),
        is_demo_data: result.is_demo_data,
    }))
}

#[derive(Debug, Deserialize)]
pub struct CompareRequest {
    pub countries: Vec<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CompareResponse {
    pub countries: Vec<Country>,
    pub rows: Vec<CompareRow>,
    pub ai_summary: String,
    pub source: AiSource,
    pub is_demo_data: bool,
}

pub async fn study_compare(
    State(state): State<AppState>,
    Json(req): Json<CompareRequest>,
) -> AppResult<Json<CompareResponse>> {
    let result = state.compare_service.compare(&req.countries).await?;
    let is_demo_data = any_demo(&result.countries);
    Ok(Json(CompareResponse {
        countries: result.countries,
        rows: result.rows,
        ai_summary: result.ai_summary,
        source: result.source,
        is_demo_data,
    }))
}
