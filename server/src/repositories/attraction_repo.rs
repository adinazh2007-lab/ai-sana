use async_trait::async_trait;
use sqlx::PgPool;

use crate::domain::{Attraction, AttractionCategory};

#[async_trait]
pub trait AttractionRepository: Send + Sync {
    async fn list_by_country(
        &self,
        country_slug: &str,
        category: Option<AttractionCategory>,
    ) -> Result<Vec<Attraction>, sqlx::Error>;
}

pub struct PgAttractionRepository {
    pool: PgPool,
}

impl PgAttractionRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl AttractionRepository for PgAttractionRepository {
    async fn list_by_country(
        &self,
        country_slug: &str,
        category: Option<AttractionCategory>,
    ) -> Result<Vec<Attraction>, sqlx::Error> {
        sqlx::query_as::<_, Attraction>(
            "SELECT id, country_slug, name, category, description, is_demo_data
             FROM attractions
             WHERE country_slug = $1
               AND ($2::attraction_category_enum IS NULL OR category = $2)
             ORDER BY name",
        )
        .bind(country_slug)
        .bind(category)
        .fetch_all(&self.pool)
        .await
    }
}
