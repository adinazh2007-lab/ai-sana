# Архитектура AI Travel & Study Advisor

Бэкенд перенесён с Rust/Axum на NestJS/TypeScript (ветка `migrate-nestjs`).
Старая Rust-версия временно сохранена в `server-rust-legacy/` для сверки -
её документацию и историю решений см. в этом же файле ниже (раздел
"Rust-версия (архив)"), а текущую архитектуру - в разделах выше.

## Слои (NestJS-бэкенд)

```
handlers (controllers)  HTTP-роуты Nest: разбор запроса (DTO + class-validator),
   |                    делегирование в сервис, тонкие - без бизнес-логики
   |
services/    бизнес-логика по модулям: ChanceService, AdvisorService,
   |         PlanService, CompareService, BudgetService, TravelService,
   |         ChatService, AuthService, AccountService
   |
ai/          абстрактный класс LlmProvider + Mock/Claude/OpenAi, prompts.ts,
   |         RagService, completeJson (JSON-схема + ретраи + fallback)
   |
Prisma (PrismaService)  типобезопасный доступ к данным, схема в prisma/schema.prisma
   |
domain/      классы и общий интерфейс: Country, University, Scholarship,
             Attraction, User, StudentProfile, Recommendation-типы, PlanItem,
             DemoFlagged
   |
PostgreSQL
```

Контроллеры не ходят в базу напрямую - только через сервисы, которые получают
`PrismaService` (глобальный провайдер из `PrismaModule`) или другие сервисы
через конструктор (DI). Каждая предметная область - отдельный Nest-модуль
(`countries`, `universities`, `scholarships`, `attractions`, `budget`, `study`,
`travel`, `chat`, `auth`, `account`, `ai`), собранные в `app.module.ts`.

## Поток запроса "страна -> RAG -> LLM -> ответ"

Пример: `POST /api/study/recommend`.

1. `StudyController` валидирует анкету (DTO + `class-validator`, глобальный
   `ValidationPipe`) и зовёт `AdvisorService`.
2. `AdvisorService` сначала получает детерминированный топ-3 от `ChanceService`
   (чистая арифметика, без ИИ) - это гарантирует, что процент в карточках ИИ
   совпадает с процентом на полосе шансов на той же странице.
3. `RagService` достаёт из PostgreSQL (через Prisma) факты по этим трём
   странам (вузы, стипендии, бюджет) и собирает текстовый блок - это и есть
   RAG-контекст.
4. `ai/prompts.ts::recommendPrompt` строит system/user-промпт с инструкцией
   "ответь только JSON по схеме X" и RAG-контекстом.
5. `completeJson` зовёт `LlmProvider.complete`, разбирает ответ как JSON
   (`parseJsonLoose`, снимает markdown-обёртку), при ошибке повторяет запрос
   один раз, при повторной ошибке - берёт заранее собранный шаблонный
   fallback. Возвращает значение и `AiSource` (`'ai'` или `'fallback'`).
6. Контроллер отдаёт JSON с `isDemoData` (вычисляется из реальных сущностей
   через `anyDemo()`, а не хардкодится).

Для `study/plan`, `study/compare`, `travel/recommend`,
`travel/:slug/attractions` (идея маршрута) и `/api/chat` используется тот же
паттерн: детерминированные данные из БД отдельно, LLM только для
текста/объяснений поверх них.

## ООП в TypeScript/NestJS

- **Инкапсуляция** - доменные классы в `src/domain/` (`Country`, `University`,
  `Scholarship`, `Attraction`, `StudentProfile`, `PlanItem`, `User`) хранят
  поля как `readonly` и предоставляют методы (`Country.languagesVec()`,
  `University.meetsMinimum()`, `Scholarship.isFullCoverage()`,
  `PlanItem.create()` - приватный конструктор + статическая фабрика, как
  `PlanItem::new` в Rust-версии). `User.toJSON()` явно исключает
  `passwordHash` из любой JSON-сериализации.
- **Наследование** - `LlmProvider` в `src/ai/llm-provider.ts` - абстрактный
  класс с абстрактным методом `complete()`; `MockProvider`, `ClaudeProvider`,
  `OpenAiProvider` наследуют его и каждый по-своему реализует вызов к LLM
  (или возврат заглушки). Сервисы зависят только от типа `LlmProvider`, не от
  конкретных наследников - это и есть замена Rust-трейта `dyn LlmProvider`.
- **Внедрение зависимостей (DI)** - все сервисы получают зависимости через
  конструктор (`constructor(private readonly countries: CountriesService)`),
  Nest сам резолвит граф зависимостей. Выбор реализации `LlmProvider`
  происходит в `AiModule` через `useFactory`, который на старте читает
  `AppConfigService.llmProvider` и возвращает нужный наследник под токеном
  `LLM_PROVIDER` (символ, т.к. внедряем по абстрактному классу/интерфейсу, а
  не по конкретному классу).
- **Модули** - `@Module({ imports, controllers, providers, exports })` это
  аналог Rust-модуля/крейта с явной границей: что видно снаружи (`exports`),
  что приватно для модуля. Например, `StudyModule` импортирует
  `CountriesModule`/`UniversitiesModule`/`ScholarshipsModule`/`AiModule` и
  не знает о `TravelModule` или `ChatModule`.

## Ключевые решения

- **GPA в шкале 0.0-4.0**, а не 10-балльной - так анкета абитуриента сразу
  сравнима с `university.minGpa` без лишней нормализации.
- **ChanceService перенесён один в один**: требования по GPA/IELTS - не
  захардкоженные числа, а среднее `minGpa`/`minIelts` по вузам страны в БД
  (3.0/6.0, если у страны пока нет вузов); бюджет сравнивается со средней
  стоимостью жизни страны (`avgMonthlyCostUsd`). Веса прежние: GPA 0.4,
  IELTS 0.35, бюджет 0.25. Это касается и США: отдельных порогов для неё в
  коде нет, они считаются динамически так же, как для остальных 7 стран.
- **MockProvider** получает заранее собранный `mockResponse` (тот же текст,
  что и hard-fallback при ошибке реального провайдера) через
  `CompletionRequest.mockResponse` - так MockProvider и fallback-ветка
  логически совпадают, и весь поток RAG -> LLM -> JSON работает без ключа.
- **Чат (SSE)** не стримит токены напрямую от Claude/OpenAI (у них разные
  форматы стриминга). Сервер получает полный текстовый ответ одним вызовом,
  затем сам нарезает его по словам и шлёт через `res.write()` с задержкой
  35мс между словами (`event: meta` в начале с источником, `event: done` в
  конце) - формат подогнан под уже существующий ручной SSE-парсер
  `web/components/ChatWidget.tsx`, фронтенд не менялся.
- **`GET /api/travel/:slug/attractions`** возвращает объект
  `{ items, routeIdea, source, isDemoData }`, а не просто массив - так
  "Идея маршрута" (LLM) приезжает в том же запросе, без отдельного эндпоинта.
- **isDemoData** в ответах вычисляется из реальных сущностей (`anyDemo()`),
  а не хардкодится `true` - когда в базу добавят недемо-данные, бейдж
  "Демо-данные" сам перестанет показываться.
- **Рейтлимит** - `@nestjs/throttler` с глобальным guard'ом, окно 60с, лимит
  из `RATE_LIMIT_PER_MINUTE`. `/health` явно исключён (`@SkipThrottle()`),
  как и в Rust-версии, где health лежал вне `/api`-роутера с лимитером.
- **Авторизация** - минимальный JWT (email/password, `argon2`, `@nestjs/jwt`,
  без refresh-токенов и ролей). `JwtStrategy.validate()` на каждый запрос
  перепроверяет пользователя из `payload.sub` в БД и кидает 401, если его уже
  нет - точная копия поведения `AuthUser`-экстрактора в Rust-версии (токен
  удалённого пользователя сразу перестаёт работать, не дожидаясь `exp`).
- **`GET /health` вне префикса `/api`** (`app.setGlobalPrefix('api', {
  exclude: [...] })`) - на него опирается `docker-compose` healthcheck и
  README (`http://localhost:8080/health`). Поле ответа приведено к
  `llmProvider` (camelCase) - единственное сознательное отличие от
  Rust-контракта, где было `llm_provider`; весь остальной JSON-контракт API
  идентичен старому.
- **Конверт ошибок** `{ error: "<код>", message: "<текст>" }` и HTTP-статусы
  (`not_found` 404, `validation_error` 400, `unauthorized` 401, `rate_limited`
  429, `ai_error` 503, `database_error`/`internal_error` 500) воспроизведены
  через `AppException` и наследников + глобальный `AppExceptionFilter`,
  который приводит к тому же виду и встроенные исключения Nest (например,
  `ValidationPipe` настроен отдавать `validation_error` с объединённым через
  `"; "` текстом всех нарушенных правил).

## База данных и Prisma

- `prisma/schema.prisma` получена через `prisma db pull` с той же Postgres,
  что использовала Rust-версия (таблицы/колонки не менялись), затем поля
  приведены к идиоматичному camelCase через `@map`/`@@map` - в БД имена
  остались snake_case (`country_slug`, `is_demo_data` и т.д.), в TS-коде
  везде camelCase, как и было в JSON-контракте API.
- Enum'ы Postgres (`mode_enum`, `attraction_category_enum`) смаплены на
  Prisma-энамы `Mode`/`AttractionCategory` с `@@map` на исходное имя типа -
  без этого Prisma искала бы несуществующий тип с именем самого TS-энама.
- Миграция `prisma/migrations/20261027000000_init` сгенерирована из схемы
  (`prisma migrate diff --from-empty`) и на уже существующей dev-базе
  отмечена как применённая (`prisma migrate resolve --applied`), без
  повторного выполнения SQL. На чистом томе `docker compose` (пустая БД)
  эта же миграция применяется как обычная через `prisma migrate deploy`.
- **`prisma/seed.ts`** переносит все demo-данные из
  `server-rust-legacy/migrations/0002-0004_*.sql` (8 стран учёбы, 7 стран
  путешествий, вузы, стипендии, достопримечательности). Идемпотентен: если в
  `countries` уже что-то есть, сидирование целиком пропускается - это проще,
  чем делать upsert по каждой строке (у `universities`/`scholarships`/
  `attractions` нет естественного уникального ключа кроме генерируемого id).
  На старте контейнера компилируется заранее (`tsc -p prisma/tsconfig.seed.json`
  в Dockerfile) и запускается как обычный JS, без `ts-node` в рантайм-образе.
- Виза (F-1 для США) не хранится отдельной таблицей/полем - такой структуры
  не было ни у одной страны и в Rust-версии. Шаги визы вписаны текстом в
  `Country.summary`, который и так передаётся в RAG-контекст для LLM, поэтому
  попадают и на карточку страны, и в сгенерированный ИИ план подготовки.

## Инфраструктура

- **PostgreSQL в Docker**: наружный порт `5433` (не `5432`), чтобы не
  конфликтовать с уже установленным локально PostgreSQL на типичной
  Windows-машине. Внутри docker-сети сервис всё равно слушает `db:5432`.
- `postgres:16-alpine` инициализируется с `POSTGRES_INITDB_ARGS=--no-locale`:
  без этого в alpine-образе нет системных локалей, и Postgres иногда отдаёт
  текст ошибок не в UTF-8.
- **Dockerfile сервера** копирует в финальный слой `node_modules` целиком из
  builder-стадии (а не делает отдельный `npm ci --omit=dev`) - так
  гарантированно переносится уже сгенерированный Prisma Client и CLI
  `prisma`, нужный в рантайме для `prisma migrate deploy` на старте
  контейнера. Образ получается больше, чем строго необходимо для продакшена,
  но для учебного проекта простота важнее размера образа - решение
  осознанное, при желании оптимизировать это первое место для правки.
  На старте: `prisma migrate deploy && node dist/prisma/seed.js && node dist/main.js`
  - тот же порядок, что был в Rust-версии через встроенный `sqlx::migrate!`.
- **NestJS 11, не 12**: `@nestjs/*@12.x` публикуется только как чистый ESM
  (`"type": "module"`, без CJS-входа). Сам скомпилированный сервер (CommonJS,
  `node dist/main.js`) при этом прекрасно работал на Node 24 - там
  `require()` умеет грузить ESM "на лету". А вот Jest использует собственный
  модульный загрузчик без этой возможности и падал на `require('@nestjs/testing')`
  с `Unexpected token 'export'`. Задача явно просила Jest, а не Vitest, поэтому
  решение - закрепить `@nestjs/*` на последней 11.x линейке (ещё чистый CJS),
  а не менять тестовый раннер.
- Next.js обращается к серверу через route handler `app/api/[...path]/route.ts`
  (не `rewrites()` в `next.config.ts`): `rewrites()` вычисляется один раз на
  этапе `next build` и "запекает" `API_INTERNAL_URL` в манифест, поэтому в
  Docker-образе (где итоговое значение переменной известно только при запуске
  контейнера, например `http://server:8080`) рантайм-прокси через rewrites
  уходил бы на адрес, актуальный во время сборки, а не во время запуска.
  Route handler читает `process.env.API_INTERNAL_URL` при каждом запросе и
  прозрачно стримит тело ответа (это и держит SSE для `/api/chat`). Ключи
  ИИ-провайдеров не попадают в браузер, CORS между браузером и сервером не
  нужен (запрос идёт сервер-сервер). Эта часть фронтенда не менялась.

---

## Rust-версия (архив)

Ниже - оригинальный текст архитектуры Rust/Axum-бэкенда, сохранён для
сверки при переносе. Код по-прежнему лежит в `server-rust-legacy/` до
подтверждённого решения об удалении.

### Слои (Rust-бэкенд)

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

### Домены и ООП в Rust

Каждая сущность (`Country`, `University`, `Scholarship`, `Attraction`, `User`,
`StudentProfile`, `PlanItem`) - `struct` c собственным `impl`. Общее поведение
вынесено в трейты: `DemoFlagged` (демо-пометка), `*Repository` (доступ к
данным), `LlmProvider` (провайдер ИИ). Слой `services` зависит только от
трейтов репозиториев и `LlmProvider`, а не от конкретных реализаций - это
позволяло подменить Postgres-репозиторий или провайдера ИИ в тестах.

### Миграции (`sqlx::migrate!`) и локальный инкрементальный `cargo build`

macro встраивает список файлов `migrations/*.sql` в бинарник на этапе
компиляции. При добавлении нового файла миграции локальный `cargo build`
иногда не замечал, что `src/main.rs` (и `tests/e2e.rs`, у которого свой
вызов `migrate!`) нужно перекомпилировать, и использовал старый кэш без
нового файла. Если после `cargo build` новая миграция не применялась -
помогал `touch server/src/main.rs server/tests/e2e.rs` и пересборка.
