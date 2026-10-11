use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use super::DemoFlagged;

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Scholarship {
    pub id: Uuid,
    pub country_slug: String,
    pub name: String,
    pub coverage_percent: i32,
    pub english_friendly: bool,
    pub deadline: Option<NaiveDate>,
    pub description: String,
    pub is_demo_data: bool,
}

impl Scholarship {
    pub fn is_full_coverage(&self) -> bool {
        self.coverage_percent >= 100
    }
}

impl DemoFlagged for Scholarship {
    fn is_demo_data(&self) -> bool {
        self.is_demo_data
    }
}
