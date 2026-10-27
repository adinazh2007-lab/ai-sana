# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

AI Travel & Study Advisor (university project "AI Sana"). Two modes: **Учёба/Study**
(admission chances, prep plan, universities/scholarships, country comparison) and
**Путешествия/Travel** (destination picker, attractions, route idea). Most code
comments and docs are in Russian.

- `web` — Next.js 16 (App Router) + TypeScript + Tailwind CSS.
- `server` — Rust (Axum + Tokio + SQLx + PostgreSQL), layered
  domain / repositories / ai / services / handlers.

Full architecture write-up (layers, request flow, rationale for key decisions):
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
data run automatically on server startup.

### Backend (`server/`, Rust)

```bash
cd server
cp ../.env.example .env
docker compose -f ../docker-compose.yml up -d db   # Postgres only
cargo run
```

- All tests: `cargo test`
- Single test: `cargo test health_check_ok` (test names are in `server/tests/e2e.rs`)
- Service/AI-layer unit tests (ChanceService, BudgetService, LLM JSON parsing) run
  without a database. `server/tests/e2e.rs` spins up the real router via
  `AppState::new` and needs Postgres running (see above).
- If a new migration file isn't picked up by an incremental `cargo build`, the
  `sqlx::migrate!` macro embedded the old file list at compile time — touch
  `server/src/main.rs` and `server/tests/e2e.rs` and rebuild.

### Frontend (`web/`, Next.js)

```bash
cd web
npm install
npm run dev     # dev server
npm run build
npm run lint     # eslint
```

No test script is configured for `web`.

Next.js proxies `/api/*` to the Rust backend via a route handler, **not**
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
handlers/    Axum HTTP routes: parse request, validate, build response
   |
services/    business logic: ChanceService, AdvisorService, PlanService,
   |         CompareService, BudgetService, TravelService, ChatService, AuthService
   |
ai/          LlmProvider trait + Mock/Claude/OpenAi impls, prompts, RagService
   |
repositories/  data-access traits + SQLx impls (Pg*Repository)
   |
domain/      Country, University, Scholarship, Attraction, User, StudentProfile,
             Recommendation, PlanItem, DemoFlagged trait
   |
PostgreSQL
```

`handlers` never touch the database directly — only through `services`/`repositories`
pulled from `AppState` ([server/src/state.rs](server/src/state.rs)), which wires every
layer once at startup. `services` depend only on repository traits and `LlmProvider`,
not concrete impls, so Postgres/the AI provider can be swapped in tests. Routes are
registered in [server/src/router.rs](server/src/router.rs).

### Request flow: country → RAG → LLM → response

Example: `POST /api/study/recommend` (same pattern for `study/plan`,
`study/compare`, `travel/recommend`, `travel/:slug/attractions`, `/api/chat`):

1. Handler validates the input (`validator`) and calls the relevant service.
2. The service first gets a deterministic top-3 from `ChanceService` (plain
   arithmetic, no AI) — this guarantees the percentage shown in AI-generated cards
   matches the percentage shown in the chance bar on the same page.
3. `RagService` pulls facts for those countries from Postgres (universities,
   scholarships, budget) and assembles a text block — this is the RAG context.
4. `ai::prompts::*` builds a system/user prompt instructing "answer with JSON matching
   schema X", with the RAG context inlined.
5. `ai::complete_json` calls `LlmProvider::complete`, parses the response as JSON,
   retries once on parse failure, and falls back to a pre-built template response on
   a second failure. Returns the value plus an `AiSource` (`ai` or `fallback`).
6. The handler returns JSON including `isDemoData`, computed from the actual entities
   involved (`domain::any_demo`), never hard-coded.

### Key decisions (see docs/ARCHITECTURE.md for the full list)

- **GPA is 0.0–4.0**, not a 10-point scale, so it's directly comparable to
  `university.min_gpa` with no normalization.
- **ChanceService** uses a transparent weighted formula (GPA 0.4, IELTS 0.35,
  budget 0.25) instead of a trained model — easier to explain and to keep in sync
  with the UI.
- **MockProvider** reuses the same `mock_response` payload as the hard-fallback path
  (passed via `CompletionRequest.mock_response`), so the mock and fallback branches
  stay logically identical.
- **Chat (SSE)** doesn't proxy token-level streaming from Claude/OpenAI (they differ).
  The server gets one full text response, then chunks it by word and sends it over SSE
  with a small delay — indistinguishable from real streaming on the frontend, but
  provider-agnostic and much simpler.
- **`GET /api/travel/:slug/attractions`** returns `{ items, routeIdea, source,
  isDemoData }` rather than a bare array, so the LLM-generated route idea rides along
  in the same request.
- **Rate limiting** is an in-memory per-IP counter (`ConnectInfo`), 1-minute window —
  a known limitation if there's a reverse proxy in front.
- **Auth** is minimal JWT (email/password, argon2, no refresh tokens/roles); the
  `AuthUser` extractor re-checks on every request that the user still exists in the DB.
- **Axum 0.7** (not 0.8): path syntax is `/countries/:slug`, not `/countries/{slug}`.
- **Next.js API proxy uses a route handler** (`web/app/api/[...path]/route.ts`), not
  `rewrites()` in `next.config.ts` — `rewrites()` bakes `API_INTERNAL_URL` in at
  `next build` time, which breaks when the real value is only known at container
  runtime (e.g. `http://server:8080` in Docker). The route handler reads
  `process.env.API_INTERNAL_URL` per-request and streams the response body
  (required for SSE on `/api/chat`).
- Postgres runs as `postgres:16-alpine` with `POSTGRES_INITDB_ARGS=--no-locale`:
  without it, alpine has no system locales and Postgres error text may not be UTF-8,
  which crashes sqlx's strict UTF-8 `ErrorResponse` parser.

### Domain modeling in Rust

Each entity (`Country`, `University`, `Scholarship`, `Attraction`, `User`,
`StudentProfile`, `PlanItem`) is a `struct` with its own `impl` (e.g.
`Country::languages_vec`, `University::meets_minimum`, `StudentProfile::gpa_normalized`).
Shared behavior goes through traits: `DemoFlagged` (demo-data flag), `*Repository`
(data access), `LlmProvider` (AI provider).

### Migrations / seed data (`server/migrations/`)

Schema plus demo seed data: 8 study countries (Germany, Czechia, South Korea, Poland,
Malaysia, China, UAE, USA) and 7 travel countries (Georgia, Turkey, Kyrgyzstan, Uzbekistan,
Azerbaijan, Thailand, Egypt). Seed data is flagged `isDemoData: true` and shown with a
"Demo data" badge on the frontend.
