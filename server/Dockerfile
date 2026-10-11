# syntax=docker/dockerfile:1
FROM rust:1-slim-bookworm AS builder
WORKDIR /app

# build-essential - для C-зависимостей крейтов (например, крипто-бэкенд rustls).
RUN apt-get update && apt-get install -y --no-install-recommends build-essential pkg-config \
    && rm -rf /var/lib/apt/lists/*

COPY Cargo.toml Cargo.lock ./
COPY src ./src
COPY migrations ./migrations

# Миграции встраиваются в бинарник на этапе компиляции (sqlx::migrate!),
# поэтому на этапе выполнения файлы migrations/ не нужны.
RUN cargo build --release

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY --from=builder /app/target/release/server /app/server

EXPOSE 8080
CMD ["/app/server"]
