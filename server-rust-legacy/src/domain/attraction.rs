use serde::{Deserialize, Serialize};
use uuid::Uuid;

use super::DemoFlagged;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "attraction_category_enum", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum AttractionCategory {
    History,
    Nature,
    City,
    Food,
    Culture,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Attraction {
    pub id: Uuid,
    pub country_slug: String,
    pub name: String,
    pub category: AttractionCategory,
    pub description: String,
    pub is_demo_data: bool,
}

impl DemoFlagged for Attraction {
    fn is_demo_data(&self) -> bool {
        self.is_demo_data
    }
}
