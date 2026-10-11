use async_trait::async_trait;
use sqlx::PgPool;
use uuid::Uuid;

/// Отметки выполнения пунктов плана подготовки (чекбоксы на странице "План").
#[async_trait]
pub trait PlanProgressRepository: Send + Sync {
    async fn set_done(&self, user_id: Uuid, plan_item_id: Uuid, done: bool) -> Result<(), sqlx::Error>;
    async fn list_done_ids(&self, user_id: Uuid) -> Result<Vec<Uuid>, sqlx::Error>;
}

pub struct PgPlanProgressRepository {
    pool: PgPool,
}

impl PgPlanProgressRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl PlanProgressRepository for PgPlanProgressRepository {
    async fn set_done(&self, user_id: Uuid, plan_item_id: Uuid, done: bool) -> Result<(), sqlx::Error> {
        sqlx::query(
            "INSERT INTO plan_progress (user_id, plan_item_id, done, updated_at)
             VALUES ($1, $2, $3, now())
             ON CONFLICT (user_id, plan_item_id) DO UPDATE SET done = $3, updated_at = now()",
        )
        .bind(user_id)
        .bind(plan_item_id)
        .bind(done)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    async fn list_done_ids(&self, user_id: Uuid) -> Result<Vec<Uuid>, sqlx::Error> {
        let rows: Vec<(Uuid,)> = sqlx::query_as(
            "SELECT plan_item_id FROM plan_progress WHERE user_id = $1 AND done = true",
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|(id,)| id).collect())
    }
}
