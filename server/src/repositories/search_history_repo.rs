use async_trait::async_trait;
use serde::Serialize;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct SearchHistoryEntry {
    pub id: Uuid,
    pub user_id: Option<Uuid>,
    pub query_type: String,
    pub query_payload: serde_json::Value,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

/// История запросов (анкеты, поиск поездок), используется для раздела "История"
/// и в будущем может обогащать контекст чата.
#[async_trait]
pub trait SearchHistoryRepository: Send + Sync {
    async fn record(
        &self,
        user_id: Option<Uuid>,
        query_type: &str,
        payload: serde_json::Value,
    ) -> Result<(), sqlx::Error>;

    async fn list_for_user(&self, user_id: Uuid, limit: i64) -> Result<Vec<SearchHistoryEntry>, sqlx::Error>;
}

pub struct PgSearchHistoryRepository {
    pool: PgPool,
}

impl PgSearchHistoryRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl SearchHistoryRepository for PgSearchHistoryRepository {
    async fn record(
        &self,
        user_id: Option<Uuid>,
        query_type: &str,
        payload: serde_json::Value,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            "INSERT INTO search_history (id, user_id, query_type, query_payload, created_at)
             VALUES (gen_random_uuid(), $1, $2, $3, now())",
        )
        .bind(user_id)
        .bind(query_type)
        .bind(payload)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    async fn list_for_user(&self, user_id: Uuid, limit: i64) -> Result<Vec<SearchHistoryEntry>, sqlx::Error> {
        sqlx::query_as::<_, SearchHistoryEntry>(
            "SELECT id, user_id, query_type, query_payload, created_at
             FROM search_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2",
        )
        .bind(user_id)
        .bind(limit)
        .fetch_all(&self.pool)
        .await
    }
}
