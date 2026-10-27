use std::sync::Arc;

use serde::{Deserialize, Serialize};

use crate::ai::{self, prompts, LlmProvider, RagService};
use crate::domain::recommendation::AiSource;
use crate::domain::{PlanItem, StudentProfile};
use crate::error::AppError;
use crate::repositories::CountryRepository;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PlanItemLlm {
    stage: String,
    title: String,
    description: String,
    month_from: u8,
    month_to: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct PlanLlmResponse {
    items: Vec<PlanItemLlm>,
}

pub struct PlanResult {
    pub items: Vec<PlanItem>,
    pub source: AiSource,
    pub is_demo_data: bool,
}

/// Генерация плана подготовки на 6-12 месяцев через LLM + RAG, с шаблонным fallback.
pub struct PlanService {
    countries: Arc<dyn CountryRepository>,
    rag: Arc<RagService>,
    provider: Arc<dyn LlmProvider>,
}

impl PlanService {
    pub fn new(countries: Arc<dyn CountryRepository>, rag: Arc<RagService>, provider: Arc<dyn LlmProvider>) -> Self {
        Self { countries, rag, provider }
    }

    pub async fn build_plan(
        &self,
        country_slug: &str,
        profile: &StudentProfile,
    ) -> Result<PlanResult, AppError> {
        let country = self
            .countries
            .get_by_slug(country_slug)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("страна {country_slug} не найдена")))?;

        let rag_context = self.rag.facts_for_study_countries(&[country_slug.to_string()]).await?;
        let (system, user) = prompts::plan_prompt(profile, &country, &rag_context.text);

        let fallback = PlanLlmResponse { items: template_plan() };
        let (parsed, source) = ai::complete_json(self.provider.as_ref(), system, user, fallback).await;

        let items = parsed
            .items
            .into_iter()
            .map(|i| PlanItem::new(&i.stage, &i.title, &i.description, i.month_from, i.month_to))
            .collect();

        Ok(PlanResult { items, source, is_demo_data: country.is_demo_data })
    }
}

/// Шаблонный план на случай недоступности ИИ - не зависит от конкретной страны,
/// но покрывает основные этапы подготовки.
fn template_plan() -> Vec<PlanItemLlm> {
    vec![
        PlanItemLlm {
            stage: "Язык".into(),
            title: "Подготовка к языковому экзамену".into(),
            description: "Пройти курс или самостоятельно подготовиться к IELTS/TOEFL, сдать пробный тест.".into(),
            month_from: 1,
            month_to: 3,
        },
        PlanItemLlm {
            stage: "Документы".into(),
            title: "Собрать пакет документов".into(),
            description: "Диплом, транскрипт оценок, мотивационное письмо, рекомендательные письма.".into(),
            month_from: 2,
            month_to: 4,
        },
        PlanItemLlm {
            stage: "Экзамены".into(),
            title: "Сдать языковой экзамен".into(),
            description: "Зарегистрироваться и сдать IELTS/TOEFL, при необходимости пересдать.".into(),
            month_from: 3,
            month_to: 5,
        },
        PlanItemLlm {
            stage: "Подача".into(),
            title: "Подать заявки в университеты".into(),
            description: "Выбрать 3-5 университетов и подать заявки до дедлайнов.".into(),
            month_from: 5,
            month_to: 7,
        },
        PlanItemLlm {
            stage: "Финансы".into(),
            title: "Подать заявки на стипендии".into(),
            description: "Подготовить заявки на стипендии и грант, подтвердить финансовую состоятельность.".into(),
            month_from: 5,
            month_to: 8,
        },
        PlanItemLlm {
            stage: "Виза".into(),
            title: "Оформить студенческую визу".into(),
            description: "После получения приглашения подать документы на визу в посольство.".into(),
            month_from: 8,
            month_to: 10,
        },
        PlanItemLlm {
            stage: "Переезд".into(),
            title: "Организовать переезд и жильё".into(),
            description: "Забронировать общежитие или квартиру, оформить страховку, купить билеты.".into(),
            month_from: 10,
            month_to: 12,
        },
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    /// См. аналогичный тест в advisor_service.rs: промпт обещает LLM camelCase-схему.
    #[test]
    fn plan_schema_parses_camel_case_from_prompt() {
        let raw = r#"{"items":[{"stage":"Язык","title":"t","description":"d","monthFrom":1,"monthTo":3}]}"#;
        let parsed: PlanLlmResponse = serde_json::from_str(raw).expect("должно разобраться");
        assert_eq!(parsed.items[0].month_from, 1);
        assert_eq!(parsed.items[0].month_to, 3);
    }
}

