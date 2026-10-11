pub mod attraction_repo;
pub mod country_repo;
pub mod plan_progress_repo;
pub mod saved_repo;
pub mod scholarship_repo;
pub mod search_history_repo;
pub mod university_repo;
pub mod user_repo;

pub use attraction_repo::{AttractionRepository, PgAttractionRepository};
pub use country_repo::{CountryRepository, PgCountryRepository};
pub use plan_progress_repo::{PgPlanProgressRepository, PlanProgressRepository};
pub use saved_repo::{PgSavedItemsRepository, SavedItemsRepository};
pub use scholarship_repo::{PgScholarshipRepository, ScholarshipRepository};
pub use search_history_repo::{PgSearchHistoryRepository, SearchHistoryRepository};
pub use university_repo::{PgUniversityRepository, UniversityRepository};
pub use user_repo::{PgUserRepository, UserRepository};
