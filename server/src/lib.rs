//! Библиотечная часть сервера: выделена отдельно от `main.rs`, чтобы
//! интеграционные/e2e-тесты в `tests/` могли собрать реальный роутер
//! (см. tests/e2e.rs) без дублирования кода запуска.

pub mod ai;
pub mod config;
pub mod domain;
pub mod error;
pub mod handlers;
pub mod rate_limit;
pub mod repositories;
pub mod router;
pub mod services;
pub mod state;
