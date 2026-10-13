use std::sync::Arc;

use serde::{Deserialize, Serialize};
use validator::Validate;

use crate::ai::{self, prompts, LlmProvider};
use crate::domain::recommendation::AiSource;
use crate::domain::{AttractionCategory, Mode};
use crate::error::AppError;
use crate::repositories::{AttractionRepository, CountryRepository};

const WEIGHT_BUDGET: f64 = 0.4;
const WEIGHT_SEASON: f64 = 0.3;
const WEIGHT_INTERESTS: f64 = 0.3;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Season {
    Winter,
    Spring,
    Summer,
    Autumn,
}

impl Season {
    fn as_str(&self) -> &'static str {
        match self {
            Season::Winter => "winter",
            Season::Spring => "spring",
            Season::Summer => "summer",
            Season::Autumn => "autumn",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Validate)]
#[serde(rename_all = "camelCase")]
pub struct TravelRecommendInput {
    #[validate(range(min = 0, max = 50_000))]
    pub budget_usd: i32,
    #[validate(range(min = 1, max = 90))]
    pub days: i32,
    pub season: Season,
    #[validate(length(max = 10))]
    pub interests: Vec<String>,
}

/// Промежуточный результат чистого скоринга (без LLM) - используется и как
/// ответ по умолчанию, и как вход для промпта, который добавляет текстовое описание.
#[derive(Debug, Clone, Serialize)]
pub struct ScoredDestination {
    pub country_slug: String,
    pub country_name: String,
    pub match_percent: u8,
    pub best_season: Option<String>,
    pub weekly_budget_usd: i32,
    pub top_attractions: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TravelRecommendation {
    pub country_slug: String,
    pub country_name: String,
    pub match_percent: u8,
    pub best_season: String,
    pub weekly_budget_usd: i32,
    pub top_attractions: Vec<String>,
    pub description: String,
    pub source: AiSource,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TravelDescriptionItem {
    country_slug: String,
    description: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct TravelDescriptionsLlm {
    items: Vec<TravelDescriptionItem>,
}

/// ИИ для путешествий: скоринг направлений по бюджету, сезону и интересам (без LLM),
/// плюс LLM для короткого описания каждого направления и "идеи маршрута" на странице страны.
pub struct TravelService {
    countries: Arc<dyn CountryRepository>,
    attractions: Arc<dyn AttractionRepository>,
    provider: Arc<dyn LlmProvider>,
}

impl TravelService {
    pub fn new(
        countries: Arc<dyn CountryRepository>,
        attractions: Arc<dyn AttractionRepository>,
        provider: Arc<dyn LlmProvider>,
    ) -> Self {
        Self { countries, attractions, provider }
    }

    pub async fn recommend(&self, input: &TravelRecommendInput) -> Result<Vec<TravelRecommendation>, AppError> {
        let countries = self.countries.list(Some(Mode::Travel)).await?;
        let mut scored = Vec::with_capacity(countries.len());

        for country in &countries {
            let attractions = self.attractions.list_by_country(&country.slug, None).await?;
            scored.push(self.score_destination(country, &attractions, input).await?);
        }

        scored.sort_by(|a, b| b.match_percent.cmp(&a.match_percent));
        let top3: Vec<ScoredDestination> = scored.into_iter().take(3).collect();

        let (system, user) = prompts::travel_recommend_prompt(&top3);
        let fallback = TravelDescriptionsLlm {
            items: top3
                .iter()
                .map(|d| TravelDescriptionItem {
                    country_slug: d.country_slug.clone(),
                    description: format!(
                        "{} хорошо подходит под твои параметры поездки, совпадение {}%.",
                        d.country_name, d.match_percent
                    ),
                })
                .collect(),
        };
        let (parsed, source) = ai::complete_json(self.provider.as_ref(), system, user, fallback).await;

        Ok(top3
            .into_iter()
            .map(|d| {
                let description = parsed
                    .items
                    .iter()
                    .find(|i| i.country_slug == d.country_slug)
                    .map(|i| i.description.clone())
                    .unwrap_or_default();
                TravelRecommendation {
                    country_slug: d.country_slug,
                    country_name: d.country_name,
                    match_percent: d.match_percent,
                    best_season: d.best_season.unwrap_or_else(|| "любой".to_string()),
                    weekly_budget_usd: d.weekly_budget_usd,
                    top_attractions: d.top_attractions,
                    description,
                    source,
                }
            })
            .collect())
    }

    async fn score_destination(
        &self,
        country: &crate::domain::Country,
        attractions: &[crate::domain::Attraction],
        input: &TravelRecommendInput,
    ) -> Result<ScoredDestination, AppError> {
        let weekly_budget_usd = (country.avg_monthly_cost_usd as f64 / 4.0).round() as i32;
        let required_total = weekly_budget_usd as f64 * (input.days as f64 / 7.0).max(1.0);
        let budget_factor = ratio(input.budget_usd as f64, required_total);

        let season_factor = match &country.best_season {
            Some(s) if s == input.season.as_str() => 1.0,
            Some(_) => 0.4,
            None => 0.6,
        };

        let interest_factor = interest_match_factor(&input.interests, attractions);

        let score =
            WEIGHT_BUDGET * budget_factor + WEIGHT_SEASON * season_factor + WEIGHT_INTERESTS * interest_factor;
        let match_percent = (score * 100.0).round().clamp(0.0, 100.0) as u8;

        let top_attractions = pick_top_attractions(&input.interests, attractions);

        Ok(ScoredDestination {
            country_slug: country.slug.clone(),
            country_name: country.name.clone(),
            match_percent,
            best_season: country.best_season.clone(),
            weekly_budget_usd,
            top_attractions,
        })
    }

    pub async fn route_idea(&self, country_slug: &str) -> Result<(String, AiSource), AppError> {
        let country = self
            .countries
            .get_by_slug(country_slug)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("страна {country_slug} не найдена")))?;
        let attractions = self.attractions.list_by_country(country_slug, None).await?;

        let (system, user) = prompts::travel_route_prompt(&country, &attractions);

        #[derive(Serialize, Deserialize, Clone)]
        struct RouteLlm {
            #[serde(rename = "routeIdea")]
            route_idea: String,
        }

        let names: Vec<String> = attractions.iter().take(4).map(|a| a.name.clone()).collect();
        let fallback = RouteLlm {
            route_idea: if names.is_empty() {
                format!("Для {} пока нет достопримечательностей в базе проекта.", country.name)
            } else {
                format!(
                    "Маршрут на несколько дней по {}: {}. Начни с самых известных мест и оставь день на отдых.",
                    country.name,
                    names.join(", ")
                )
            },
        };

        let (parsed, source) = ai::complete_json(self.provider.as_ref(), system, user, fallback).await;
        Ok((parsed.route_idea, source))
    }
}

fn ratio(actual: f64, required: f64) -> f64 {
    if required <= 0.0 {
        1.0
    } else {
        (actual / required).clamp(0.0, 1.0)
    }
}

fn interest_match_factor(interests: &[String], attractions: &[crate::domain::Attraction]) -> f64 {
    if interests.is_empty() {
        return 1.0;
    }
    let available: std::collections::HashSet<String> = attractions
        .iter()
        .map(|a| category_str(a.category).to_string())
        .collect();
    let matched = interests.iter().filter(|i| available.contains(i.as_str())).count();
    (matched as f64 / interests.len() as f64).clamp(0.0, 1.0)
}

fn pick_top_attractions(interests: &[String], attractions: &[crate::domain::Attraction]) -> Vec<String> {
    let mut matching: Vec<&crate::domain::Attraction> = attractions
        .iter()
        .filter(|a| interests.is_empty() || interests.iter().any(|i| i == category_str(a.category)))
        .collect();
    if matching.is_empty() {
        matching = attractions.iter().collect();
    }
    matching.into_iter().take(3).map(|a| a.name.clone()).collect()
}

fn category_str(category: AttractionCategory) -> &'static str {
    match category {
        AttractionCategory::History => "history",
        AttractionCategory::Nature => "nature",
        AttractionCategory::City => "city",
        AttractionCategory::Food => "food",
        AttractionCategory::Culture => "culture",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ratio_is_clamped() {
        assert_eq!(ratio(100.0, 50.0), 1.0);
        assert_eq!(ratio(0.0, 50.0), 0.0);
    }

    #[test]
    fn interest_match_factor_full_when_empty() {
        assert_eq!(interest_match_factor(&[], &[]), 1.0);
    }

    /// См. аналогичный тест в advisor_service.rs: промпт обещает LLM camelCase-схему.
    #[test]
    fn travel_description_schema_parses_camel_case_from_prompt() {
        let raw = r#"{"items":[{"countrySlug":"georgia","description":"d"}]}"#;
        let parsed: TravelDescriptionsLlm = serde_json::from_str(raw).expect("должно разобраться");
        assert_eq!(parsed.items[0].country_slug, "georgia");
    }
}
