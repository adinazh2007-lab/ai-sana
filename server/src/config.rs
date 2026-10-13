use std::env;

/// Провайдер LLM, выбирается переменной окружения `LLM_PROVIDER`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LlmProviderKind {
    Mock,
    Claude,
    OpenAi,
}

/// Конфигурация приложения, собирается один раз из переменных окружения при старте.
#[derive(Debug, Clone)]
pub struct AppConfig {
    pub database_url: String,
    pub server_port: u16,
    pub cors_origin: String,
    pub jwt_secret: String,
    pub jwt_expires_hours: i64,
    pub llm_provider: LlmProviderKind,
    pub anthropic_api_key: Option<String>,
    pub anthropic_model: String,
    pub openai_api_key: Option<String>,
    pub openai_model: String,
    pub openai_base_url: String,
    pub rate_limit_per_minute: u32,
}

impl AppConfig {
    /// Читает конфигурацию из переменных окружения (предварительно подгруженных из .env).
    pub fn from_env() -> Self {
        let llm_provider_raw = env::var("LLM_PROVIDER").unwrap_or_else(|_| "mock".into());
        let anthropic_api_key = non_empty(env::var("ANTHROPIC_API_KEY").ok());
        let openai_api_key = non_empty(env::var("OPENAI_API_KEY").ok());

        // Если выбран провайдер с LLM, но ключа нет, откатываемся на Mock
        // и предупреждаем в логах (см. main.rs) - это осознанный fallback по правилам проекта.
        let llm_provider = match llm_provider_raw.to_lowercase().as_str() {
            "claude" if anthropic_api_key.is_some() => LlmProviderKind::Claude,
            "openai" if openai_api_key.is_some() => LlmProviderKind::OpenAi,
            _ => LlmProviderKind::Mock,
        };

        Self {
            database_url: env::var("DATABASE_URL")
                .unwrap_or_else(|_| "postgres://advisor:advisor@localhost:5432/ai_travel_advisor".into()),
            server_port: env::var("SERVER_PORT")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(8080),
            cors_origin: env::var("CORS_ORIGIN").unwrap_or_else(|_| "http://localhost:3000".into()),
            jwt_secret: env::var("JWT_SECRET").unwrap_or_else(|_| "change-me-in-production".into()),
            jwt_expires_hours: env::var("JWT_EXPIRES_HOURS")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(168),
            llm_provider,
            anthropic_api_key,
            anthropic_model: env::var("ANTHROPIC_MODEL")
                .unwrap_or_else(|_| "claude-3-5-haiku-latest".into()),
            openai_api_key,
            openai_model: env::var("OPENAI_MODEL").unwrap_or_else(|_| "gpt-4o-mini".into()),
            // По умолчанию настоящий OpenAI; можно указать любой OpenAI-совместимый
            // эндпойнт, например Gemini: https://generativelanguage.googleapis.com/v1beta/openai/
            openai_base_url: env::var("OPENAI_BASE_URL")
                .unwrap_or_else(|_| "https://api.openai.com/v1".into()),
            rate_limit_per_minute: env::var("RATE_LIMIT_PER_MINUTE")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(60),
        }
    }
}

fn non_empty(v: Option<String>) -> Option<String> {
    v.filter(|s| !s.trim().is_empty())
}
