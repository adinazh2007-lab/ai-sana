use serde::{Deserialize, Serialize};
use uuid::Uuid;

use super::DemoFlagged;

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct University {
    pub id: Uuid,
    pub country_slug: String,
    pub name: String,
    pub city: String,
    pub english_programs: bool,
    pub tuition_usd_per_year: i32,
    pub min_gpa: f64,
    pub min_ielts: f64,
    pub website: Option<String>,
    pub is_demo_data: bool,
}

impl University {
    /// Проверка, что профиль абитуриента (по формальным минимумам) подходит под вуз.
    pub fn meets_minimum(&self, gpa: f64, ielts: f64) -> bool {
        gpa >= self.min_gpa && ielts >= self.min_ielts
    }
}

impl DemoFlagged for University {
    fn is_demo_data(&self) -> bool {
        self.is_demo_data
    }
}
