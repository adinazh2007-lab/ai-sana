use std::sync::Arc;

use chrono::{DateTime, Utc};
use sqlx::PgPool;

use crate::domain::{Country, Scholarship, University};
use crate::repositories::{CountryRepository, ScholarshipRepository, UniversityRepository};

/// Факты, извлечённые из PostgreSQL перед вызовом LLM (RAG): ответ модели должен
/// опираться только на них, чтобы снизить вероятность выдумывания данных.
pub struct RagContext {
    pub text: String,
    pub updated_at: DateTime<Utc>,
}

/// Собирает факты о странах, университетах и стипендиях в текстовый блок для промпта.
pub struct RagService {
    countries: Arc<dyn CountryRepository>,
    universities: Arc<dyn UniversityRepository>,
    scholarships: Arc<dyn ScholarshipRepository>,
    pool: PgPool,
}

impl RagService {
    pub fn new(
        countries: Arc<dyn CountryRepository>,
        universities: Arc<dyn UniversityRepository>,
        scholarships: Arc<dyn ScholarshipRepository>,
        pool: PgPool,
    ) -> Self {
        Self {
            countries,
            universities,
            scholarships,
            pool,
        }
    }

    /// Факты по набору стран для учёбы: сводка страны + топ вузов + топ стипендий.
    pub async fn facts_for_study_countries(&self, slugs: &[String]) -> Result<RagContext, sqlx::Error> {
        let countries = self.countries.get_many(slugs).await?;
        let mut blocks = Vec::new();

        for country in &countries {
            let unis = self.universities.list_by_country(&country.slug).await?;
            let scholarships = self.scholarships.list_by_country(&country.slug).await?;
            blocks.push(format_country_block(country, &unis, &scholarships));
        }

        Ok(RagContext {
            text: blocks.join("\n\n"),
            updated_at: self.latest_update(slugs).await?,
        })
    }

    async fn latest_update(&self, slugs: &[String]) -> Result<DateTime<Utc>, sqlx::Error> {
        let row: Option<(Option<DateTime<Utc>>,)> = sqlx::query_as(
            "SELECT MAX(u) FROM (
                SELECT MAX(updated_at) AS u FROM countries WHERE slug = ANY($1)
                UNION ALL SELECT MAX(updated_at) FROM universities WHERE country_slug = ANY($1)
                UNION ALL SELECT MAX(updated_at) FROM scholarships WHERE country_slug = ANY($1)
             ) t",
        )
        .bind(slugs)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.and_then(|(u,)| u).unwrap_or_else(Utc::now))
    }
}

fn format_country_block(country: &Country, unis: &[University], scholarships: &[Scholarship]) -> String {
    let uni_lines: Vec<String> = unis
        .iter()
        .take(5)
        .map(|u| {
            format!(
                "  - {} ({}): минимум GPA {:.1}, IELTS {:.1}, стоимость {} USD/год, программы на английском: {}",
                u.name, u.city, u.min_gpa, u.min_ielts, u.tuition_usd_per_year, bool_ru(u.english_programs)
            )
        })
        .collect();

    let sch_lines: Vec<String> = scholarships
        .iter()
        .take(5)
        .map(|s| format!("  - {}: покрытие {}%, {}", s.name, s.coverage_percent, s.description))
        .collect();

    format!(
        "Страна: {} ({})\nОписание: {}\nЯзыки: {}\nВалюта: {}\nСредний месячный бюджет: {} USD\nУниверситеты:\n{}\nСтипендии:\n{}",
        country.name,
        country.region,
        country.summary,
        country.languages_vec().join(", "),
        country.currency,
        country.avg_monthly_cost_usd,
        if uni_lines.is_empty() { "  нет данных".into() } else { uni_lines.join("\n") },
        if sch_lines.is_empty() { "  нет данных".into() } else { sch_lines.join("\n") },
    )
}

fn bool_ru(v: bool) -> &'static str {
    if v {
        "да"
    } else {
        "нет"
    }
}
