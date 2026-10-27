# AI Travel & Study Advisor

Университетский проект (AI Sana). ИИ-советник по учёбе за рубежом и
путешествиям. Два режима: **Учёба** (шансы на поступление, план подготовки,
университеты и стипендии, сравнение стран) и **Путешествия** (подбор
направления, достопримечательности, идея маршрута).

Архитектура и ключевые решения - в [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Стек

- `web` - Next.js (App Router) + TypeScript + Tailwind CSS, шрифты Outfit/Manrope.
- `server` - NestJS (TypeScript, Prisma, PostgreSQL), слои domain / services /
  handlers (controllers) / ai. Старая Rust-версия временно в
  `server-rust-legacy/` до подтверждённого переноса.

## Быстрый запуск (Docker)

```bash
cp .env.example .env
docker compose up --build
```

- Фронтенд: http://localhost:3000
- API: http://localhost:8080/health
- PostgreSQL: localhost:5433 (внешний порт, чтобы не конфликтовать с уже
  установленным локально PostgreSQL на 5432; внутри docker-сети - `db:5432`)

Миграции и демо-данные (seed) применяются автоматически при старте сервера.

## ИИ без API-ключа

По умолчанию `LLM_PROVIDER=mock` - используется `MockProvider`, который
возвращает заранее собранные, но реалистичные ответы без реального вызова
Claude/OpenAI. Весь поток (RAG -> "LLM" -> JSON -> UI) работает полностью
локально. Чтобы включить настоящую модель, в `.env` укажите:

```env
LLM_PROVIDER=claude
ANTHROPIC_API_KEY=sk-...
```

(или `LLM_PROVIDER=openai` + `OPENAI_API_KEY`). Если ключ не задан или
провайдер недоступен, сервер автоматически откатывается на `MockProvider`.

## Локальная разработка без Docker

### Backend

```bash
cd server
cp ../.env.example .env
npm install
# поднять только PostgreSQL из docker-compose:
docker compose -f ../docker-compose.yml up -d db
npx prisma migrate deploy   # применить схему
npx prisma db seed          # демо-данные (безопасно повторять - идемпотентно)
npm run start:dev
```

Юнит-тесты сервисов и AI-слоя (ChanceService, BudgetService, парсинг JSON от
LLM, MockProvider) не требуют базы данных:

```bash
cd server
npm test
```

e2e-тесты (`server/test/app.e2e-spec.ts`) поднимают реальное приложение и
требуют запущенный и засеянный PostgreSQL:

```bash
cd server
docker compose -f ../docker-compose.yml up -d db   # если ещё не запущен
npm run test:e2e
```

### Frontend

```bash
cd web
npm install
npm run dev
```

Next.js проксирует `/api/*` на бэкенд через route handler
`app/api/[...path]/route.ts` (не `rewrites()` в `next.config.ts` - см.
"Ключевые решения" в [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)),
переменная `API_INTERNAL_URL`, по умолчанию `http://localhost:8080`.

## Структура репозитория

```
/web                Next.js
  app/(main)/page.tsx                  Главная (выбор режима)
  app/study/page.tsx                   Подбор и шансы
  app/study/plan/page.tsx              План на 6-12 месяцев
  app/study/catalog/page.tsx           Университеты и стипендии
  app/study/country/[slug]/page.tsx    Страна + калькулятор бюджета
  app/study/compare/page.tsx           Сравнение стран
  app/travel/page.tsx                  Подбор поездки
  app/travel/country/[slug]/page.tsx   Страна + достопримечательности
  components/  lib/api.ts  lib/types.ts
/server             NestJS
  src/domain/        Country, University, Scholarship, Attraction, User,
                     StudentProfile, Recommendation-типы, PlanItem
  src/{countries,universities,scholarships,attractions}/  модули-справочники
  src/study/         ChanceService, AdvisorService, PlanService, CompareService
  src/travel/, src/budget/, src/chat/, src/auth/, src/account/
  src/ai/            LlmProvider (абстрактный класс), Mock/Claude/OpenAi,
                     prompts.ts, rag.service.ts, complete-json.ts
  prisma/schema.prisma, prisma/migrations/, prisma/seed.ts - схема и демо-seed:
                     8 стран для учёбы (Германия, Чехия, Южная Корея, Польша,
                     Малайзия, Китай, ОАЭ, США) и 7 для путешествий (Грузия,
                     Турция, Кыргызстан, Узбекистан, Азербайджан, Таиланд,
                     Египет)
/server-rust-legacy Старая Rust-версия (до подтверждения - не удалять)
docs/
  ARCHITECTURE.md    слои, поток запроса, принятые решения
  PASSPORT.md         заготовка паспорта проекта для защиты
```

## Переменные окружения

См. [.env.example](.env.example) - там же комментарии по каждой переменной
(БД, порт сервера, CORS, JWT, провайдер ИИ, лимит запросов).

## Демо-данные

Страны, университеты, стипендии и достопримечательности в seed-миграции -
учебные демо-данные (`isDemoData: true`), на фронтенде помечены бейджем
"Демо-данные". Перед реальным использованием проверяйте цифры на
официальных сайтах университетов, посольств и визовых центров.
