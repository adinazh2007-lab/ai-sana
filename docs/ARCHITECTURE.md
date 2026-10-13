# Архитектура AI Travel & Study Advisor

## Слои (Rust-бэкенд)

```
handlers/    HTTP-роуты Axum: разбор запроса, валидация, сборка ответа
   |
services/    бизнес-логика: ChanceService, AdvisorService, PlanService,
   |         CompareService, BudgetService, TravelService, ChatService, AuthService
   |
ai/          LlmProvider (trait) + Mock/Claude/OpenAi, prompts, RagService
   |
repositories/  трейты доступа к данным + реализации на SQLx (Pg*Repository)
   |
domain/      структуры и трейты: Country, University, Scholarship, Attraction,
             User, StudentProfile, Recommendation, PlanItem, DemoFlagged
   |
PostgreSQL
```

`handlers` не ходят в базу напрямую - только через `services`/`repositories` из
`AppState` (src/state.rs), который собирает все слои один раз при старте.

## Поток запроса "страна -> RAG -> LLM -> ответ"

Пример: `POST /api/study/recommend`.

1. `handlers/study.rs` валидирует анкету (`validator`) и зовёт `AdvisorService`.
2. `AdvisorService` сначала получает детерминированный топ-3 от `ChanceService`
   (чистая арифметика, без ИИ) - это гарантирует, что процент в карточках ИИ
   совпадает с процентом на полосе шансов на той же странице.
3. `RagService` достаёт из PostgreSQL факты по этим трём странам (вузы,
   стипендии, бюджет) и собирает текстовый блок - это и есть RAG-контекст.
4. `ai::prompts::recommend_prompt` строит system/user-промпт с инструкцией
   "ответь только JSON по схеме X" и RAG-контекстом.
5. `ai::complete_json` зовёт `LlmProvider::complete`, разбирает ответ как JSON,
   при ошибке повторяет запрос один раз, при повторной ошибке - берёт
   заранее собранный шаблонный fallback. Возвращает значение и `AiSource`
   (`ai` или `fallback`).
6. Хендлер отдаёт JSON с `isDemoData` (вычисляется из реальных данных, а не
   хардкодится, см. `domain::any_demo`).

Для `study/plan`, `study/compare`, `travel/recommend`, `travel/:slug/attractions`
(идея маршрута) и `/api/chat` используется тот же паттерн: детерминированные
данные из БД отдельно, LLM только для текста/объяснений поверх них.

## Ключевые решения

- **GPA в шкале 0.0-4.0**, а не 10-балльной - так анкета абитуриента сразу
  сравнима с `university.min_gpa` без лишней нормализации.
- **ChanceService** - взвешенная формула (GPA 0.4, IELTS 0.35, бюджет 0.25),
  без логистической регрессии (linfa) - для демо-проекта простая прозрачная
  формула важнее точности модели, и её проще объяснить на защите.
- **MockProvider** получает заранее собранный `mock_response` (тот же текст,
  что и hard-fallback при ошибке реального провайдера) через
  `CompletionRequest.mock_response` - так MockProvider и fallback-ветка
  логически совпадают, и весь поток RAG -> LLM -> JSON работает без ключа.
- **Чат (SSE)** не стримит токены напрямую от Claude/OpenAI (у них разные
  форматы стриминга). Сервер получает полный текстовый ответ одним вызовом,
  затем сам нарезает его по словам и шлёт через SSE с небольшой задержкой -
  с точки зрения фронтенда это неотличимо от честного стриминга, но сильно
  проще и провайдер-независимо.
- **TravelService**: `best_season` - отдельное поле у `Country` (NULL для
  стран учёбы), а не хардкод в коде. Интересы пользователя сопоставляются
  напрямую с `AttractionCategory` (history/nature/city/food/culture) - так
  скоринг направлений полностью управляется данными из БД, без отдельного
  справочника тегов.
- **GET /api/travel/:slug/attractions** возвращает объект
  `{ items, routeIdea, source, isDemoData }`, а не просто массив - так
  "Идея маршрута" (LLM) приезжает в том же запросе, без отдельного эндпоинта.
- **isDemoData** в ответах вычисляется из реальных сущностей
  (`domain::any_demo`), а не хардкодится `true` - когда в базу добавят
  недемо-данные, бейдж "Демо-данные" сам перестанет показываться.
- **Рейтлимит** - простой in-memory счётчик на IP (`ConnectInfo`), окно 1
  минута. За одним хопом реверс-прокси все запросы могут выглядеть с одного
  IP - для учебного проекта это осознанно принятое ограничение.
- **Авторизация** - минимальный JWT (email/password, argon2, без refresh-
  токенов и ролей). `AuthUser`-экстрактор на каждый запрос перепроверяет, что
  пользователь из токена всё ещё существует в БД.
- **Axum 0.7** (а не 0.8): синтаксис путей `/countries/:slug`, а не
  `/countries/{slug}`.

## Инфраструктура

- **PostgreSQL в Docker**: наружный порт `5433` (не `5432`), чтобы не
  конфликтовать с уже установленным локально PostgreSQL на типичной
  Windows-машине. Внутри docker-сети сервис всё равно слушает `db:5432`.
- `postgres:16-alpine` инициализируется с `POSTGRES_INITDB_ARGS=--no-locale`:
  без этого в alpine-образе нет системных локалей, и Postgres иногда отдаёт
  текст ошибок не в UTF-8, из-за чего sqlx (у которого строгий UTF-8-парсер
  ErrorResponse) аварийно завершается с общей ошибкой "non-UTF-8 string".
- Next.js обращается к Rust через route handler `app/api/[...path]/route.ts`
  (не `rewrites()` в `next.config.ts`): `rewrites()` вычисляется один раз на
  этапе `next build` и "запекает" `API_INTERNAL_URL` в манифест, поэтому в
  Docker-образе (где итоговое значение переменной известно только при запуске
  контейнера, например `http://server:8080`) рантайм-прокси через rewrites
  уходил бы на адрес, актуальный во время сборки, а не во время запуска.
- **Миграции (`sqlx::migrate!`) и локальный инкрементальный `cargo build`**:
  macro встраивает список файлов `migrations/*.sql` в бинарник на этапе
  компиляции. При добавлении нового файла миграции локальный `cargo build`
  иногда не замечает, что `src/main.rs` (и `tests/e2e.rs`, у которого свой
  вызов `migrate!`) нужно перекомпилировать, и использует старый кэш без
  нового файла. Если после `cargo build` новая миграция не применяется -
  `touch server/src/main.rs server/tests/e2e.rs` и пересобрать. В
  `docker compose build` этой проблемы нет: образ собирается с нуля каждый
  раз без локального `target/`.
  Route handler читает `process.env.API_INTERNAL_URL` при каждом запросе и
  прозрачно стримит тело ответа (это и держит SSE для `/api/chat`). Ключи
  ИИ-провайдеров не попадают в браузер, CORS между браузером и Rust не нужен
  (запрос идёт сервер-сервер).

## Домены и ООП в Rust

Каждая сущность (`Country`, `University`, `Scholarship`, `Attraction`, `User`,
`StudentProfile`, `PlanItem`) - `struct` c собственным `impl` (например,
`Country::languages_vec`, `University::meets_minimum`,
`StudentProfile::gpa_normalized`). Общее поведение вынесено в трейты:
`DemoFlagged` (демо-пометка), `*Repository` (доступ к данным),
`LlmProvider` (провайдер ИИ). Слой `services` зависит только от трейтов
репозиториев и `LlmProvider`, а не от конкретных реализаций - это позволяет
подменить Postgres-репозиторий или провайдера ИИ в тестах.
