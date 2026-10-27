pub mod attraction;
pub mod country;
pub mod plan_item;
pub mod recommendation;
pub mod scholarship;
pub mod student_profile;
pub mod university;
pub mod user;

pub use attraction::{Attraction, AttractionCategory};
pub use country::{Country, Mode};
pub use plan_item::PlanItem;
pub use recommendation::{ChanceLevel, ChanceResult, RecommendationReason};
pub use scholarship::Scholarship;
pub use student_profile::StudentProfile;
pub use university::University;
pub use user::User;

/// Общий трейт для доменных сущностей, которые могут быть демо-данными
/// (пока база не заполнена реальными цифрами). Используется, чтобы
/// единообразно выставлять фронтенду пометку "Демо-данные".
pub trait DemoFlagged {
    fn is_demo_data(&self) -> bool;
}

/// true, если хотя бы одна из сущностей помечена как демо-данные -
/// используется, чтобы показать на фронтенде бейдж "Демо-данные".
pub fn any_demo<T: DemoFlagged>(items: &[T]) -> bool {
    items.iter().any(|i| i.is_demo_data())
}
