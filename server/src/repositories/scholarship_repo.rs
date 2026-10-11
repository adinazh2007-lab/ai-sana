use async_trait::async_trait;
use sqlx::PgPool;

use crate::domain::Scholarship;

#[async_trait]
pub trait ScholarshipRepository: Send + Sync {
    async fn list(
        &self,
        country_slug: Option<&str>,
        english_only: Option<bool>,
    ) -> Result<Vec<Scholarship>, sqlx::Error>;

    async fn list_by_country(&self, country_slug: &str) -> Result<Vec<Scholarship>, sqlx::Error>;
}

pub struct PgScholarshipRepository {
    pool: PgPool,
}

impl PgScholarshipRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl ScholarshipRepository for PgScholarshipRepository {
    async fn list(
        &self,
        country_slug: Option<&str>,
        english_only: Option<bool>,
    ) -> Result<Vec<Scholarship>, sqlx::Error> {
        sqlx::query_as::<_, Scholarship>(
            "SELECT id, country_slug, name, coverage_percent, english_friendly, deadline,
                    description, is_demo_data
             FROM scholarships
             WHERE ($1::text IS NULL OR country_slug = $1)
               AND ($2::bool IS NULL OR english_friendly = $2)
             ORDER BY coverage_percent DESC",
        )
        .bind(country_slug)
        .bind(english_only)
        .fetch_all(&self.pool)
        .await
    }

    async fn list_by_country(&self, country_slug: &str) -> Result<Vec<Scholarship>, sqlx::Error> {
        sqlx::query_as::<_, Scholarship>(
            "SELECT id, country_slug, name, coverage_percent, english_friendly, deadline,
                    description, is_demo_data
             FROM scholarships WHERE country_slug = $1 ORDER BY coverage_percent DESC",
        )
        .bind(country_slug)
        .fetch_all(&self.pool)
        .await
    }
}
