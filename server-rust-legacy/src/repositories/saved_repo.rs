use async_trait::async_trait;
use serde::Serialize;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct SavedItem {
    pub id: Uuid,
    pub user_id: Uuid,
    pub item_type: String,
    pub item_ref: String,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

/// Избранное пользователя (страны, вузы, стипендии, направления путешествий).
#[async_trait]
pub trait SavedItemsRepository: Send + Sync {
    async fn add(&self, user_id: Uuid, item_type: &str, item_ref: &str) -> Result<SavedItem, sqlx::Error>;
    async fn remove(&self, user_id: Uuid, item_type: &str, item_ref: &str) -> Result<(), sqlx::Error>;
    async fn list(&self, user_id: Uuid) -> Result<Vec<SavedItem>, sqlx::Error>;
}

pub struct PgSavedItemsRepository {
    pool: PgPool,
}

impl PgSavedItemsRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl SavedItemsRepository for PgSavedItemsRepository {
    async fn add(&self, user_id: Uuid, item_type: &str, item_ref: &str) -> Result<SavedItem, sqlx::Error> {
        sqlx::query_as::<_, SavedItem>(
            "INSERT INTO saved_items (id, user_id, item_type, item_ref, created_at)
             VALUES (gen_random_uuid(), $1, $2, $3, now())
             ON CONFLICT (user_id, item_type, item_ref) DO UPDATE SET created_at = saved_items.created_at
             RETURNING id, user_id, item_type, item_ref, created_at",
        )
        .bind(user_id)
        .bind(item_type)
        .bind(item_ref)
        .fetch_one(&self.pool)
        .await
    }

    async fn remove(&self, user_id: Uuid, item_type: &str, item_ref: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM saved_items WHERE user_id = $1 AND item_type = $2 AND item_ref = $3")
            .bind(user_id)
            .bind(item_type)
            .bind(item_ref)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    async fn list(&self, user_id: Uuid) -> Result<Vec<SavedItem>, sqlx::Error> {
        sqlx::query_as::<_, SavedItem>(
            "SELECT id, user_id, item_type, item_ref, created_at
             FROM saved_items WHERE user_id = $1 ORDER BY created_at DESC",
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await
    }
}
