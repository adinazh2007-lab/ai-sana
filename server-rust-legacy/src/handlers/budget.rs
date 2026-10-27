use axum::extract::State;
use axum::Json;

use super::validate_ext::validate;
use crate::error::AppResult;
use crate::services::{BudgetInput, BudgetResult, BudgetService};
use crate::state::AppState;

pub async fn calc_budget(State(_state): State<AppState>, Json(input): Json<BudgetInput>) -> AppResult<Json<BudgetResult>> {
    validate(&input)?;
    Ok(Json(BudgetService::calc(&input)))
}
