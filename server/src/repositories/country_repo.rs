use async_trait::async_trait;
use sqlx::PgPool;

use crate::domain::{Country, Mode};

/// Трейт доступа к данным о странах. Позволяет подменить реализацию
/// (например, в тестах - заглушкой в памяти вместо реальной Postgres).
#[async_trait]
pub trait CountryRepository: Send + Sync {
    async fn list(&self, mode: Option<Mode>) -> Result<Vec<Country>, sqlx::Error>;
    async fn get_by_slug(&self, slug: &str) -> Result<Option<Country>, sqlx::Error>;
    async fn get_many(&self, slugs: &[String]) -> Result<Vec<Country>, sqlx::Error>;
}

pub struct PgCountryRepository {
    pool: PgPool,
}

impl PgCountryRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl CountryRepository for PgCountryRepository {
    async fn list(&self, mode: Option<Mode>) -> Result<Vec<Country>, sqlx::Error> {
        match mode {
            Some(m) => {
                sqlx::query_as::<_, Country>(
                    "SELECT slug, name, region, mode, hero_image, summary, languages, currency,
                            avg_monthly_cost_usd, english_friendly, is_demo_data, best_season
                     FROM countries WHERE mode = $1 ORDER BY name",
                )
                .bind(m)
                .fetch_all(&self.pool)
                .await
            }
            None => {
                sqlx::query_as::<_, Country>(
                    "SELECT slug, name, region, mode, hero_image, summary, languages, currency,
                            avg_monthly_cost_usd, english_friendly, is_demo_data, best_season
                     FROM countries ORDER BY name",
                )
                .fetch_all(&self.pool)
                .await
            }
        }
    }

    async fn get_by_slug(&self, slug: &str) -> Result<Option<Country>, sqlx::Error> {
        sqlx::query_as::<_, Country>(
            "SELECT slug, name, region, mode, hero_image, summary, languages, currency,
                    avg_monthly_cost_usd, english_friendly, is_demo_data, best_season
             FROM countries WHERE slug = $1",
        )
        .bind(slug)
        .fetch_optional(&self.pool)
        .await
    }

    async fn get_many(&self, slugs: &[String]) -> Result<Vec<Country>, sqlx::Error> {
        sqlx::query_as::<_, Country>(
            "SELECT slug, name, region, mode, hero_image, summary, languages, currency,
                    avg_monthly_cost_usd, english_friendly, is_demo_data, best_season
             FROM countries WHERE slug = ANY($1) ORDER BY name",
        )
        .bind(slugs)
        .fetch_all(&self.pool)
        .await
    }
}
