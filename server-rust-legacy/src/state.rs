use std::sync::Arc;

use sqlx::PgPool;

use crate::ai::{self, LlmProvider, RagService};
use crate::config::AppConfig;
use crate::rate_limit::RateLimiter;
use crate::repositories::{
    AttractionRepository, CountryRepository, PgAttractionRepository, PgCountryRepository,
    PgPlanProgressRepository, PgSavedItemsRepository, PgScholarshipRepository, PgSearchHistoryRepository,
    PgUniversityRepository, PgUserRepository, PlanProgressRepository, SavedItemsRepository,
    ScholarshipRepository, SearchHistoryRepository, UniversityRepository, UserRepository,
};
use crate::services::{
    AdvisorService, AuthService, ChanceService, ChatService, CompareService, PlanService, TravelService,
};

/// Общее состояние приложения, которое расшаривается между хендлерами Axum.
/// Собирает слои domain -> repositories -> ai -> services в одну точку инициализации.
#[derive(Clone)]
pub struct AppState {
    pub config: Arc<AppConfig>,
    pub pool: PgPool,

    pub countries: Arc<dyn CountryRepository>,
    pub universities: Arc<dyn UniversityRepository>,
    pub scholarships: Arc<dyn ScholarshipRepository>,
    pub attractions: Arc<dyn AttractionRepository>,
    pub users: Arc<dyn UserRepository>,
    pub saved_items: Arc<dyn SavedItemsRepository>,
    pub search_history: Arc<dyn SearchHistoryRepository>,
    pub plan_progress: Arc<dyn PlanProgressRepository>,

    pub llm_provider: Arc<dyn LlmProvider>,

    pub chance_service: Arc<ChanceService>,
    pub advisor_service: Arc<AdvisorService>,
    pub plan_service: Arc<PlanService>,
    pub compare_service: Arc<CompareService>,
    pub travel_service: Arc<TravelService>,
    pub chat_service: Arc<ChatService>,
    pub auth_service: Arc<AuthService>,
    pub rate_limiter: Arc<RateLimiter>,
}

impl AppState {
    pub fn new(pool: PgPool, config: AppConfig) -> Self {
        let config = Arc::new(config);

        let countries: Arc<dyn CountryRepository> = Arc::new(PgCountryRepository::new(pool.clone()));
        let universities: Arc<dyn UniversityRepository> = Arc::new(PgUniversityRepository::new(pool.clone()));
        let scholarships: Arc<dyn ScholarshipRepository> = Arc::new(PgScholarshipRepository::new(pool.clone()));
        let attractions: Arc<dyn AttractionRepository> = Arc::new(PgAttractionRepository::new(pool.clone()));
        let users: Arc<dyn UserRepository> = Arc::new(PgUserRepository::new(pool.clone()));
        let saved_items: Arc<dyn SavedItemsRepository> = Arc::new(PgSavedItemsRepository::new(pool.clone()));
        let search_history: Arc<dyn SearchHistoryRepository> =
            Arc::new(PgSearchHistoryRepository::new(pool.clone()));
        let plan_progress: Arc<dyn PlanProgressRepository> =
            Arc::new(PgPlanProgressRepository::new(pool.clone()));

        let llm_provider = ai::build_provider(&config);
        let rag = Arc::new(RagService::new(
            countries.clone(),
            universities.clone(),
            scholarships.clone(),
            pool.clone(),
        ));

        let chance_service = Arc::new(ChanceService::new(countries.clone(), universities.clone()));
        let advisor_service = Arc::new(AdvisorService::new(
            chance_service.clone(),
            rag.clone(),
            llm_provider.clone(),
        ));
        let plan_service = Arc::new(PlanService::new(countries.clone(), rag.clone(), llm_provider.clone()));
        let compare_service = Arc::new(CompareService::new(
            countries.clone(),
            universities.clone(),
            scholarships.clone(),
            rag.clone(),
            llm_provider.clone(),
        ));
        let travel_service = Arc::new(TravelService::new(
            countries.clone(),
            attractions.clone(),
            llm_provider.clone(),
        ));
        let chat_service = Arc::new(ChatService::new(countries.clone(), rag.clone(), llm_provider.clone()));
        let auth_service = Arc::new(AuthService::new(config.jwt_secret.clone(), config.jwt_expires_hours));
        let rate_limiter = Arc::new(RateLimiter::new(config.rate_limit_per_minute));

        Self {
            config,
            pool,
            countries,
            universities,
            scholarships,
            attractions,
            users,
            saved_items,
            search_history,
            plan_progress,
            llm_provider,
            chance_service,
            advisor_service,
            plan_service,
            compare_service,
            travel_service,
            chat_service,
            auth_service,
            rate_limiter,
        }
    }
}
