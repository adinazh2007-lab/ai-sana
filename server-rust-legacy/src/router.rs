use std::time::Duration;

use axum::http::{HeaderValue, Method};
use axum::middleware;
use axum::routing::{get, post};
use axum::Router;
use tower_http::cors::CorsLayer;
use tower_http::timeout::TimeoutLayer;
use tower_http::trace::TraceLayer;

use crate::handlers::{account, auth, budget, chat, countries, health, scholarships, study, travel, universities};
use crate::rate_limit::rate_limit_middleware;
use crate::state::AppState;

pub fn build_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_methods([Method::GET, Method::POST, Method::DELETE])
        .allow_headers(tower_http::cors::Any)
        .allow_origin(
            state
                .config
                .cors_origin
                .parse::<HeaderValue>()
                .unwrap_or_else(|_| HeaderValue::from_static("http://localhost:3000")),
        );

    let api_routes = Router::new()
        .route("/countries", get(countries::list_countries))
        .route("/countries/:slug", get(countries::get_country))
        .route("/universities", get(universities::list_universities))
        .route("/scholarships", get(scholarships::list_scholarships))
        .route("/travel/:slug/attractions", get(travel::list_attractions))
        .route("/study/chances", post(study::study_chances))
        .route("/study/recommend", post(study::study_recommend))
        .route("/study/plan", post(study::study_plan))
        .route("/study/compare", post(study::study_compare))
        .route("/budget/calc", post(budget::calc_budget))
        .route("/travel/recommend", post(travel::travel_recommend))
        .route("/chat", post(chat::chat_stream))
        .route("/auth/register", post(auth::register))
        .route("/auth/login", post(auth::login))
        .route("/me", get(account::me))
        .route("/saved", get(account::list_saved).post(account::add_saved).delete(account::remove_saved))
        .route("/history", get(account::list_history).post(account::record_history))
        .route(
            "/plan/progress",
            get(account::list_plan_progress).post(account::update_plan_progress),
        )
        .layer(middleware::from_fn_with_state(state.clone(), rate_limit_middleware));

    Router::new()
        .route("/health", get(health::health))
        .nest("/api", api_routes)
        .layer(TraceLayer::new_for_http())
        // 60с с запасом: complete_json (ai/mod.rs) делает до двух попыток к LLM,
        // каждая ограничена 20с таймаутом HTTP-клиента (см. claude/openai_provider.rs) -
        // нужно успеть дождаться обеих попыток и откатиться на fallback, а не
        // оборвать запрос раньше, чем сработает собственная отказоустойчивость.
        .layer(TimeoutLayer::with_status_code(
            axum::http::StatusCode::GATEWAY_TIMEOUT,
            Duration::from_secs(60),
        ))
        .layer(cors)
        .with_state(state)
}
