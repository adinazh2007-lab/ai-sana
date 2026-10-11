use serde::{Deserialize, Serialize};

use super::DemoFlagged;

/// Режим приложения: учёба или путешествия. Страна относится к одному из режимов,
/// чтобы не смешивать каталоги (например, Германия для учёбы, Грузия для путешествий).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "mode_enum", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum Mode {
    Study,
    Travel,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Country {
    pub slug: String,
    pub name: String,
    pub region: String,
    pub mode: Mode,
    pub hero_image: Option<String>,
    pub summary: String,
    /// Хранится как JSON-массив строк в колонке `languages` (jsonb).
    pub languages: serde_json::Value,
    pub currency: String,
    pub avg_monthly_cost_usd: i32,
    pub english_friendly: bool,
    pub is_demo_data: bool,
    /// Только для режима "travel": сезон, когда поездка в страну наиболее комфортна.
    /// Используется TravelService как один из факторов скоринга направлений.
    pub best_season: Option<String>,
}

impl Country {
    /// Языки страны как вектор строк (для сериализации и бизнес-логики).
    pub fn languages_vec(&self) -> Vec<String> {
        self.languages
            .as_array()
            .map(|arr| arr.iter().filter_map(|v| v.as_str().map(String::from)).collect())
            .unwrap_or_default()
    }

    pub fn belongs_to(&self, mode: Mode) -> bool {
        self.mode == mode
    }
}

impl DemoFlagged for Country {
    fn is_demo_data(&self) -> bool {
        self.is_demo_data
    }
}
