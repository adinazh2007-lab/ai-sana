# AI Travel & Study Advisor

Университетский проект (AI Sana). ИИ-советник по учёбе за рубежом и путешествиям.

Статус: в разработке, см. `docs/ARCHITECTURE.md`.

## Стек

- `web` - Next.js (App Router) + TypeScript + Tailwind CSS
- `server` - Rust (Axum, Tokio, SQLx, PostgreSQL)

## Быстрый запуск

```bash
cp .env.example .env
docker compose up --build
```

- Фронтенд: http://localhost:3000
- API: http://localhost:8080/health

Подробности запуска, переменных окружения и деплоя будут добавлены на этапе 8.
