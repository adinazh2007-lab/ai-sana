use std::collections::HashMap;
use std::net::{IpAddr, SocketAddr};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use axum::extract::{ConnectInfo, State};
use axum::http::Request;
use axum::middleware::Next;
use axum::response::Response;

use crate::error::AppError;
use crate::state::AppState;

struct Bucket {
    count: u32,
    window_start: Instant,
}

/// Простой лимитер запросов: скользящее окно в 1 минуту на IP-адрес клиента.
/// Для продакшена за полноценным обратным прокси лучше использовать IP из
/// X-Forwarded-For - здесь взят ConnectInfo как разумный по умолчанию (см. ARCHITECTURE.md).
pub struct RateLimiter {
    buckets: Mutex<HashMap<IpAddr, Bucket>>,
    limit_per_minute: u32,
}

impl RateLimiter {
    pub fn new(limit_per_minute: u32) -> Self {
        Self {
            buckets: Mutex::new(HashMap::new()),
            limit_per_minute,
        }
    }

    fn check(&self, ip: IpAddr) -> bool {
        let mut buckets = self.buckets.lock().expect("rate limiter mutex poisoned");
        let now = Instant::now();
        let entry = buckets.entry(ip).or_insert_with(|| Bucket { count: 0, window_start: now });

        if now.duration_since(entry.window_start) > Duration::from_secs(60) {
            entry.count = 0;
            entry.window_start = now;
        }

        entry.count += 1;
        entry.count <= self.limit_per_minute
    }
}

pub async fn rate_limit_middleware(
    State(state): State<AppState>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    request: Request<axum::body::Body>,
    next: Next,
) -> Result<Response, AppError> {
    if state.rate_limiter.check(addr.ip()) {
        Ok(next.run(request).await)
    } else {
        Err(AppError::RateLimited)
    }
}
