//! Лёгкие e2e-проверки поверх реального роутера Axum и PostgreSQL.
//! Требуют поднятой базы: `docker compose up -d db` (см. README), иначе
//! тест завершится с понятной ошибкой подключения.

use std::net::SocketAddr;

use axum::body::Body;
use axum::extract::ConnectInfo;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
use serde_json::{json, Value};
use sqlx::postgres::PgPoolOptions;
use tower::ServiceExt;

use server::config::AppConfig;
use server::router::build_router;
use server::state::AppState;

/// В реальном сервере `ConnectInfo<SocketAddr>` подставляет
/// `into_make_service_with_connect_info` (см. main.rs); в тестах роутер вызывается
/// напрямую через `oneshot`, поэтому для middleware-лимитера запросов (rate_limit.rs)
/// нужно подставить его вручную в расширения запроса.
fn with_fake_connect_info(mut req: Request<Body>) -> Request<Body> {
    let addr: SocketAddr = "127.0.0.1:12345".parse().unwrap();
    req.extensions_mut().insert(ConnectInfo(addr));
    req
}

async fn test_app() -> axum::Router {
    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://advisor:advisor@localhost:5433/ai_travel_advisor".to_string());

    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&database_url)
        .await
        .expect("не удалось подключиться к тестовой БД - запустите `docker compose up -d db`");

    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .expect("миграции должны применяться без ошибок");

    let config = AppConfig::from_env();
    build_router(AppState::new(pool, config))
}

async fn body_json(response: axum::response::Response) -> Value {
    let bytes = response.into_body().collect().await.expect("body").to_bytes();
    serde_json::from_slice(&bytes).expect("ответ должен быть валидным JSON")
}

#[tokio::test]
async fn health_check_ok() {
    let app = test_app().await;
    let response = app
        .oneshot(Request::builder().uri("/health").body(Body::empty()).unwrap())
        .await
        .unwrap();

    assert_eq!(response.status(), StatusCode::OK);
    let body = body_json(response).await;
    assert_eq!(body["status"], "ok");
}

#[tokio::test]
async fn budget_calc_sums_correctly() {
    let app = test_app().await;
    let payload = json!({ "rent": 400, "food": 200, "transport": 50, "tuition": 1200, "other": 50 });

    let response = app
        .oneshot(with_fake_connect_info(
            Request::builder()
                .method("POST")
                .uri("/api/budget/calc")
                .header("content-type", "application/json")
                .body(Body::from(payload.to_string()))
                .unwrap(),
        ))
        .await
        .unwrap();

    assert_eq!(response.status(), StatusCode::OK);
    let body = body_json(response).await;
    assert_eq!(body["monthlyTotal"], 800);
    assert_eq!(body["yearlyTotal"], 9600);
}

#[tokio::test]
async fn unknown_country_returns_404() {
    let app = test_app().await;
    let response = app
        .oneshot(with_fake_connect_info(
            Request::builder()
                .uri("/api/countries/no-such-country")
                .body(Body::empty())
                .unwrap(),
        ))
        .await
        .unwrap();

    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn list_study_countries_returns_seed_data() {
    let app = test_app().await;
    let response = app
        .oneshot(with_fake_connect_info(
            Request::builder()
                .uri("/api/countries?mode=study")
                .body(Body::empty())
                .unwrap(),
        ))
        .await
        .unwrap();

    assert_eq!(response.status(), StatusCode::OK);
    let body = body_json(response).await;
    let slugs: Vec<&str> = body.as_array().unwrap().iter().map(|c| c["slug"].as_str().unwrap()).collect();
    assert!(slugs.contains(&"germany"));
}

#[tokio::test]
async fn register_login_and_me_flow_works() {
    let app = test_app().await;
    let email = format!("e2e-{}@example.com", uuid::Uuid::new_v4());

    let register_response = app
        .clone()
        .oneshot(with_fake_connect_info(
            Request::builder()
                .method("POST")
                .uri("/api/auth/register")
                .header("content-type", "application/json")
                .body(Body::from(json!({ "email": email, "password": "secret123" }).to_string()))
                .unwrap(),
        ))
        .await
        .unwrap();
    assert_eq!(register_response.status(), StatusCode::CREATED);
    let register_body = body_json(register_response).await;
    let token = register_body["token"].as_str().unwrap().to_string();

    let me_response = app
        .oneshot(with_fake_connect_info(
            Request::builder()
                .uri("/api/me")
                .header("authorization", format!("Bearer {token}"))
                .body(Body::empty())
                .unwrap(),
        ))
        .await
        .unwrap();
    assert_eq!(me_response.status(), StatusCode::OK);
    let me_body = body_json(me_response).await;
    assert_eq!(me_body["email"], email);
}
