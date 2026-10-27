# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

AI Travel & Study Advisor (university project "AI Sana"). Two modes: **Учёба/Study**
(admission chances, prep plan, universities/scholarships, country comparison) and
**Путешествия/Travel** (destination picker, attractions, route idea). Most code
comments and docs are in Russian.

- `web` — Next.js 16 (App Router) + TypeScript + Tailwind CSS.
- `server` — NestJS 11 (TypeScript, Prisma, PostgreSQL), layered
  domain / services / handlers (controllers) / ai. Backend was migrated from
  Rust/Axum on branch `migrate-nestjs`; the old Rust backend is kept at
  `server-rust-legacy/` until the migration is confirmed, do not delete it
  without explicit instruction.

Full architecture write-up (layers, request flow, rationale for key decisions,
including the Rust-version archive for comparison):
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Commands

### Full stack (Docker)

```bash
cp .env.example .env
docker compose up --build
```

Frontend: http://localhost:3000, API: http://localhost:8080/health,
Postgres exposed on host port **5433** (maps to `db:5432` inside the compose network,
to avoid clashing with a locally installed Postgres on 5432). Migrations and seed
data run automatically on server startup (`prisma migrate deploy && node
dist/prisma/seed.js`, seed is idempotent — skips itself if `countries` already
has rows).

### Backend (`server/`, NestJS)

```bash
cd server
cp ../.env.example .env
docker compose -f ../docker-compose.yml up -d db   # Postgres only
npm install
npx prisma migrate deploy   # apply schema
npx prisma db seed          # demo data (safe to re-run, idempotent)
npm run start:dev
```

- All unit tests: `npm test` — ChanceService, BudgetService, LLM JSON parsing
  (`parseJsonLoose`/`completeJson`), MockProvider don't need a database.
- e2e tests: `npm run test:e2e` (`server/test/app.e2e-spec.ts`) spin up the
  real `AppModule` via `configureApp()` (shared with `main.ts`) and need
  Postgres running and seeded (see above).
- `@nestjs/*` is pinned to the **11.x** line, not 12 — 12.x ships ESM-only
  (`"type": "module"`, no CJS entry), which Jest's own module loader can't
  `require()` (Node's native `require(esm)` works fine, Jest's doesn't). The
  task asked for Jest, so the fix is pinning Nest's major version, not
  switching test runners.
- `prisma/schema.prisma` was introspected (`prisma db pull`) from the same
  Postgres the Rust version used; DB table/column names are still snake_case
  (`@map`/`@@map` to camelCase in TS). Enum types `mode_enum` /
  `attraction_category_enum` are mapped to `Mode`/`AttractionCategory` via
  `@@map` — don't rename the Prisma enum without keeping that mapping, or
  Prisma will look for a Postgres type matching the new name and fail.

### Frontend (`web/`, Next.js)

```bash
cd web
npm install
npm run dev     # dev server
npm run build
npm run lint     # eslint
```

No test script is configured for `web`. Frontend was **not** touched by the
Rust→NestJS backend migration — same API contract, same env vars.

Next.js proxies `/api/*` to the backend via a route handler, **not**
`next.config.ts` `rewrites()` (see "Key decisions" below) — set `API_INTERNAL_URL`
(default `http://localhost:8080`).

## Environment variables

See [.env.example](.env.example) (commented, Russian). Key ones: `DATABASE_URL`,
`CORS_ORIGIN`, `JWT_SECRET`/`JWT_EXPIRES_HOURS`, `RATE_LIMIT_PER_MINUTE`,
`API_INTERNAL_URL` (web → server), and the AI provider block below.

### AI provider

`LLM_PROVIDER=mock` by default — `MockProvider` returns realistic canned responses,
no real API call; the full RAG → "LLM" → JSON → UI flow works with no key. To use a
real model:

```env
LLM_PROVIDER=claude
ANTHROPIC_API_KEY=sk-...
```

or `LLM_PROVIDER=openai` + `OPENAI_API_KEY` (`OPENAI_BASE_URL` can point at any
OpenAI-compatible endpoint, e.g. Google's Gemini endpoint, to use Gemini through the
same provider). If no key is set or the provider errors, the server falls back to
`MockProvider`/a hard-coded fallback automatically.

## Architecture

### Backend layering (`server/src`)

```
handlers (controllers)  Nest HTTP routes: DTO + class-validator, delegate to a service
   |
services/    business logic, one area per module: ChanceService, AdvisorService,
   |         PlanService, CompareService, BudgetService, TravelService, ChatService,
   |         AuthService, AccountService
   |
ai/          LlmProvider abstract class + Mock/Claude/OpenAi, prompts.ts, RagService,
   |         completeJson (retry + fallback)
   |
PrismaService (DI, global)
   |
domain/      Country, University, Scholarship, Attraction, User, StudentProfile,
             Recommendation types, PlanItem, DemoFlagged interface
   |
PostgreSQL
```

Controllers never touch the database directly — only through services, which get
`PrismaService` or other services injected via the constructor (standard Nest DI).
Each problem area is its own Nest module (`countries`, `universities`,
`scholarships`, `attractions`, `budget`, `study`, `travel`, `chat`, `auth`,
`account`, `ai`), wired together in `app.module.ts`.

### Request flow: country → RAG → LLM → response

Example: `POST /api/study/recommend` (same pattern for `study/plan`,
`study/compare`, `travel/recommend`, `travel/:slug/attractions`, `/api/chat`):

1. The controller validates the input (DTO + `class-validator`, global
   `ValidationPipe`) and calls the relevant service.
2. The service first gets a deterministic top-3 from `ChanceService` (plain
   arithmetic, no AI) — this guarantees the percentage shown in AI-generated cards
   matches the percentage shown in the chance bar on the same page.
3. `RagService` pulls facts for those countries from Postgres via Prisma
   (universities, scholarships, budget) and assembles a text block — this is
   the RAG context.
4. `ai/prompts.ts` builds a system/user prompt instructing "answer with JSON matching
   schema X", with the RAG context inlined.
5. `completeJson` calls `LlmProvider.complete`, parses the response as JSON
   (`parseJsonLoose` strips a markdown fence if present), retries once on parse
   failure, and falls back to a pre-built template response on a second failure.
   Returns the value plus an `AiSource` (`'ai'` or `'fallback'`).
6. The controller returns JSON including `isDemoData`, computed from the actual
   entities involved (`anyDemo()` in `domain/demo-flagged.ts`), never hard-coded.

### Key decisions (see docs/ARCHITECTURE.md for the full list)

- **GPA is 0.0–4.0**, not a 10-point scale, so it's directly comparable to
  `university.minGpa` with no normalization.
- **ChanceService** ported 1:1 from Rust: GPA/IELTS requirements are **not**
  hardcoded — they're the average `minGpa`/`minIelts` across a country's
  universities in the DB (falls back to 3.0/6.0 if a country has none yet).
  Budget is compared against `country.avgMonthlyCostUsd`. Weights unchanged:
  GPA 0.4, IELTS 0.35, budget 0.25. This applies to USA too — there are no
  USA-specific hardcoded thresholds anywhere in the code.
- **MockProvider** reuses the same `mockResponse` payload as the hard-fallback path
  (passed via `CompletionRequest.mockResponse`), so the mock and fallback branches
  stay logically identical.
- **Chat (SSE)** doesn't proxy token-level streaming from Claude/OpenAI (they differ).
  The server gets one full text response, then chunks it by word and sends it over SSE
  with a 35ms delay via raw `res.write()` (`event: meta` first with the source,
  `event: done` last) — the exact wire format was matched to the existing manual
  SSE parser in `web/components/ChatWidget.tsx`, which was not changed.
- **`GET /api/travel/:slug/attractions`** returns `{ items, routeIdea, source,
  isDemoData }` rather than a bare array, so the LLM-generated route idea rides along
  in the same request.
- **Rate limiting** is `@nestjs/throttler` with a global guard, 60s window,
  limit from `RATE_LIMIT_PER_MINUTE`. `/health` is excluded via `@SkipThrottle()`.
- **Auth** is minimal JWT (email/password, argon2, `@nestjs/jwt`, no refresh
  tokens/roles); `JwtStrategy.validate()` re-checks on every request that the
  user from `payload.sub` still exists in the DB and throws 401 otherwise —
  same behavior as the old Rust `AuthUser` extractor (a deleted user's token
  stops working immediately, not just at `exp`).
- **`GET /health` stays outside the `/api` prefix** (`app.setGlobalPrefix('api',
  { exclude: [...] })`) — docker-compose healthcheck and README both hit the bare
  path. Its `llmProvider` field is now camelCase (was `llm_provider` in Rust) —
  the one deliberate contract change; everything else is byte-for-byte the same
  JSON shape as before.
- **Error envelope** `{ error: "<code>", message: "<text>" }` with the same codes/
  statuses as before (`not_found` 404, `validation_error` 400, `unauthorized` 401,
  `rate_limited` 429, `ai_error` 503, `database_error`/`internal_error` 500),
  implemented via `AppException` subclasses + a global `AppExceptionFilter`.
- **`@nestjs/*` pinned to 11.x, not 12.x** — see the Jest note above.
- **Next.js API proxy uses a route handler** (`web/app/api/[...path]/route.ts`), not
  `rewrites()` in `next.config.ts` — `rewrites()` bakes `API_INTERNAL_URL` in at
  `next build` time, which breaks when the real value is only known at container
  runtime (e.g. `http://server:8080` in Docker). The route handler reads
  `process.env.API_INTERNAL_URL` per-request and streams the response body
  (required for SSE on `/api/chat`). Unchanged by the backend migration.
- Postgres runs as `postgres:16-alpine` with `POSTGRES_INITDB_ARGS=--no-locale`:
  without it, alpine has no system locales and Postgres error text may not be UTF-8.

### Domain modeling (TypeScript, `server/src/domain/`)

Each entity (`Country`, `University`, `Scholarship`, `Attraction`, `User`,
`StudentProfile`, `PlanItem`) is a class with `readonly` fields and its own
methods (e.g. `Country.languagesVec()`, `University.meetsMinimum()`,
`PlanItem.create()` — private constructor + static factory). Shared behavior
goes through a plain interface, `DemoFlagged`. `LlmProvider`
(`server/src/ai/llm-provider.ts`) is an abstract class with an abstract
`complete()` method; `MockProvider`/`ClaudeProvider`/`OpenAiProvider` extend
it. Services depend on the `LlmProvider` type (injected by DI via the
`LLM_PROVIDER` token, resolved in `AiModule` from `AppConfigService.llmProvider`),
never on a concrete provider class — the TS equivalent of the old `dyn LlmProvider`.

### Migrations / seed data (`server/prisma/`)

`schema.prisma` + `migrations/20261027000000_init` + `seed.ts`. Schema plus demo
seed data: 8 study countries (Germany, Czechia, South Korea, Poland, Malaysia,
China, UAE, USA) and 7 travel countries (Georgia, Turkey, Kyrgyzstan, Uzbekistan,
Azerbaijan, Thailand, Egypt). Seed data is flagged `isDemoData: true` and shown
with a "Demo data" badge on the frontend. USA has no dedicated visa table/column
(none existed for any country in the Rust version either) — F-1 visa steps are
plain text inside `Country.summary`, which is what `RagService` feeds to the LLM,
so they surface both on the country page and in the AI-generated prep plan.
