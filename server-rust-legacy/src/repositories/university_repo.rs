use async_trait::async_trait;
use sqlx::PgPool;

use crate::domain::University;

#[async_trait]
pub trait UniversityRepository: Send + Sync {
    async fn list(
        &self,
        country_slug: Option<&str>,
        english_only: Option<bool>,
    ) -> Result<Vec<University>, sqlx::Error>;

    async fn list_by_country(&self, country_slug: &str) -> Result<Vec<University>, sqlx::Error>;
}

pub struct PgUniversityRepository {
    pool: PgPool,
}

impl PgUniversityRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl UniversityRepository for PgUniversityRepository {
    async fn list(
        &self,
        country_slug: Option<&str>,
        english_only: Option<bool>,
    ) -> Result<Vec<University>, sqlx::Error> {
        sqlx::query_as::<_, University>(
            "SELECT id, country_slug, name, city, english_programs, tuition_usd_per_year,
                    min_gpa, min_ielts, website, is_demo_data
             FROM universities
             WHERE ($1::text IS NULL OR country_slug = $1)
               AND ($2::bool IS NULL OR english_programs = $2)
             ORDER BY name",
        )
        .bind(country_slug)
        .bind(english_only)
        .fetch_all(&self.pool)
        .await
    }

    async fn list_by_country(&self, country_slug: &str) -> Result<Vec<University>, sqlx::Error> {
        sqlx::query_as::<_, University>(
            "SELECT id, country_slug, name, city, english_programs, tuition_usd_per_year,
                    min_gpa, min_ielts, website, is_demo_data
             FROM universities WHERE country_slug = $1 ORDER BY name",
        )
        .bind(country_slug)
        .fetch_all(&self.pool)
        .await
    }
}
