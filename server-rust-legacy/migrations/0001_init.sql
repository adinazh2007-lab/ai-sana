-- Этап 2: базовая схема. Домены: Country, University, Scholarship, Attraction,
-- User, SavedItem, SearchHistoryEntry, PlanProgress (см. server/src/domain).

CREATE TYPE mode_enum AS ENUM ('study', 'travel');
CREATE TYPE attraction_category_enum AS ENUM ('history', 'nature', 'city', 'food', 'culture');

CREATE TABLE countries (
    slug                TEXT PRIMARY KEY,
    name                TEXT NOT NULL,
    region              TEXT NOT NULL,
    mode                mode_enum NOT NULL,
    hero_image          TEXT,
    summary             TEXT NOT NULL,
    languages           JSONB NOT NULL DEFAULT '[]'::jsonb,
    currency            TEXT NOT NULL,
    avg_monthly_cost_usd INTEGER NOT NULL,
    english_friendly    BOOLEAN NOT NULL DEFAULT false,
    is_demo_data        BOOLEAN NOT NULL DEFAULT true,
    best_season         TEXT,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_countries_mode ON countries (mode);

CREATE TABLE universities (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    country_slug         TEXT NOT NULL REFERENCES countries (slug) ON DELETE CASCADE,
    name                 TEXT NOT NULL,
    city                 TEXT NOT NULL,
    english_programs     BOOLEAN NOT NULL DEFAULT false,
    tuition_usd_per_year INTEGER NOT NULL,
    min_gpa              DOUBLE PRECISION NOT NULL,
    min_ielts            DOUBLE PRECISION NOT NULL,
    website              TEXT,
    is_demo_data         BOOLEAN NOT NULL DEFAULT true,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_universities_country ON universities (country_slug);

CREATE TABLE scholarships (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    country_slug      TEXT NOT NULL REFERENCES countries (slug) ON DELETE CASCADE,
    name              TEXT NOT NULL,
    coverage_percent  INTEGER NOT NULL,
    english_friendly  BOOLEAN NOT NULL DEFAULT false,
    deadline          DATE,
    description       TEXT NOT NULL,
    is_demo_data      BOOLEAN NOT NULL DEFAULT true,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_scholarships_country ON scholarships (country_slug);

CREATE TABLE attractions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    country_slug  TEXT NOT NULL REFERENCES countries (slug) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    category      attraction_category_enum NOT NULL,
    description   TEXT NOT NULL,
    is_demo_data  BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX idx_attractions_country ON attractions (country_slug);

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE saved_items (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    item_type   TEXT NOT NULL,
    item_ref    TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, item_type, item_ref)
);

CREATE TABLE search_history (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID REFERENCES users (id) ON DELETE CASCADE,
    query_type     TEXT NOT NULL,
    query_payload  JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_search_history_user ON search_history (user_id);

CREATE TABLE plan_progress (
    user_id       UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    plan_item_id  UUID NOT NULL,
    done          BOOLEAN NOT NULL DEFAULT false,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, plan_item_id)
);
