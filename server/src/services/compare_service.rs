use std::sync::Arc;

use serde::{Deserialize, Serialize};

use crate::ai::{self, prompts, LlmProvider, RagService};
use crate::domain::recommendation::AiSource;
use crate::domain::Country;
use crate::error::AppError;
use crate::repositories::{CountryRepository, ScholarshipRepository, UniversityRepository};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CompareRow {
    pub label: String,
    pub values: Vec<String>,
}

pub struct CompareResult {
    pub countries: Vec<Country>,
    pub rows: Vec<CompareRow>,
    pub ai_summary: String,
    pub source: AiSource,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct CompareLlmResponse {
    summary: String,
}

/// Сравнение нескольких стран: таблица строится из данных БД (без ИИ),
/// а текстовый вывод - через LLM + RAG.
pub struct CompareService {
    countries: Arc<dyn CountryRepository>,
    universities: Arc<dyn UniversityRepository>,
    scholarships: Arc<dyn ScholarshipRepository>,
    rag: Arc<RagService>,
    provider: Arc<dyn LlmProvider>,
}

impl CompareService {
    pub fn new(
        countries: Arc<dyn CountryRepository>,
        universities: Arc<dyn UniversityRepository>,
        scholarships: Arc<dyn ScholarshipRepository>,
        rag: Arc<RagService>,
        provider: Arc<dyn LlmProvider>,
    ) -> Self {
        Self { countries, universities, scholarships, rag, provider }
    }

    pub async fn compare(&self, slugs: &[String]) -> Result<CompareResult, AppError> {
        if slugs.len() < 2 {
            return Err(AppError::Validation("выберите хотя бы две страны для сравнения".into()));
        }

        let countries = self.countries.get_many(slugs).await?;
        if countries.len() != slugs.len() {
            return Err(AppError::NotFound("одна из стран не найдена".into()));
        }

        let mut rows = vec![
            CompareRow {
                label: "Регион".into(),
                values: countries.iter().map(|c| c.region.clone()).collect(),
            },
            CompareRow {
                label: "Языки".into(),
                values: countries.iter().map(|c| c.languages_vec().join(", ")).collect(),
            },
            CompareRow {
                label: "Средний бюджет в месяц".into(),
                values: countries.iter().map(|c| format!("{} USD", c.avg_monthly_cost_usd)).collect(),
            },
            CompareRow {
                label: "Программы на английском".into(),
                values: countries.iter().map(|c| if c.english_friendly { "Да".into() } else { "Ограничено".into() }).collect(),
            },
        ];

        let mut min_gpa_values = Vec::new();
        let mut min_ielts_values = Vec::new();
        let mut scholarship_values = Vec::new();
        for country in &countries {
            let unis = self.universities.list_by_country(&country.slug).await?;
            let (gpa, ielts) = average_requirements(&unis);
            min_gpa_values.push(format!("{gpa:.1}"));
            min_ielts_values.push(format!("{ielts:.1}"));

            let scholarships = self.scholarships.list_by_country(&country.slug).await?;
            let best = scholarships.iter().map(|s| s.coverage_percent).max().unwrap_or(0);
            scholarship_values.push(if best > 0 { format!("до {best}%") } else { "нет данных".into() });
        }
        rows.push(CompareRow { label: "Средний минимум GPA у вузов".into(), values: min_gpa_values });
        rows.push(CompareRow { label: "Средний минимум IELTS у вузов".into(), values: min_ielts_values });
        rows.push(CompareRow { label: "Лучшая стипендия".into(), values: scholarship_values });

        let rag_context = self.rag.facts_for_study_countries(slugs).await?;
        let (system, user) = prompts::compare_prompt(&countries, &rag_context.text);
        let fallback = CompareLlmResponse {
            summary: format!(
                "Сравнение {}: смотри таблицу выше по бюджету, требованиям вузов и стипендиям. \
                 Выбирай страну по тому, какой критерий для тебя важнее - стоимость обучения, \
                 язык программы или твои шансы по GPA/IELTS.",
                countries.iter().map(|c| c.name.as_str()).collect::<Vec<_>>().join(" и "),
            ),
        };

        let (parsed, source) = ai::complete_json(self.provider.as_ref(), system, user, fallback).await;

        Ok(CompareResult { countries, rows, ai_summary: parsed.summary, source })
    }
}

fn average_requirements(unis: &[crate::domain::University]) -> (f64, f64) {
    if unis.is_empty() {
        return (0.0, 0.0);
    }
    let count = unis.len() as f64;
    let gpa = unis.iter().map(|u| u.min_gpa).sum::<f64>() / count;
    let ielts = unis.iter().map(|u| u.min_ielts).sum::<f64>() / count;
    (gpa, ielts)
}
