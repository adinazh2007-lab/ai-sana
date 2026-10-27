-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "mode_enum" AS ENUM ('study', 'travel');

-- CreateEnum
CREATE TYPE "attraction_category_enum" AS ENUM ('history', 'nature', 'city', 'food', 'culture');

-- CreateTable
CREATE TABLE "countries" (
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "mode" "mode_enum" NOT NULL,
    "hero_image" TEXT,
    "summary" TEXT NOT NULL,
    "languages" JSONB NOT NULL DEFAULT '[]',
    "currency" TEXT NOT NULL,
    "avg_monthly_cost_usd" INTEGER NOT NULL,
    "english_friendly" BOOLEAN NOT NULL DEFAULT false,
    "is_demo_data" BOOLEAN NOT NULL DEFAULT true,
    "best_season" TEXT,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "universities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "country_slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "english_programs" BOOLEAN NOT NULL DEFAULT false,
    "tuition_usd_per_year" INTEGER NOT NULL,
    "min_gpa" DOUBLE PRECISION NOT NULL,
    "min_ielts" DOUBLE PRECISION NOT NULL,
    "website" TEXT,
    "is_demo_data" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarships" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "country_slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "coverage_percent" INTEGER NOT NULL,
    "english_friendly" BOOLEAN NOT NULL DEFAULT false,
    "deadline" DATE,
    "description" TEXT NOT NULL,
    "is_demo_data" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attractions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "country_slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "attraction_category_enum" NOT NULL,
    "description" TEXT NOT NULL,
    "is_demo_data" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "attractions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "item_type" TEXT NOT NULL,
    "item_ref" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "query_type" TEXT NOT NULL,
    "query_payload" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plan_progress" (
    "user_id" UUID NOT NULL,
    "plan_item_id" UUID NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plan_progress_pkey" PRIMARY KEY ("user_id","plan_item_id")
);

-- CreateIndex
CREATE INDEX "idx_countries_mode" ON "countries"("mode");

-- CreateIndex
CREATE INDEX "idx_universities_country" ON "universities"("country_slug");

-- CreateIndex
CREATE INDEX "idx_scholarships_country" ON "scholarships"("country_slug");

-- CreateIndex
CREATE INDEX "idx_attractions_country" ON "attractions"("country_slug");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "saved_items_user_id_item_type_item_ref_key" ON "saved_items"("user_id", "item_type", "item_ref");

-- CreateIndex
CREATE INDEX "idx_search_history_user" ON "search_history"("user_id");

-- AddForeignKey
ALTER TABLE "universities" ADD CONSTRAINT "universities_country_slug_fkey" FOREIGN KEY ("country_slug") REFERENCES "countries"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarships" ADD CONSTRAINT "scholarships_country_slug_fkey" FOREIGN KEY ("country_slug") REFERENCES "countries"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attractions" ADD CONSTRAINT "attractions_country_slug_fkey" FOREIGN KEY ("country_slug") REFERENCES "countries"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_items" ADD CONSTRAINT "saved_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_history" ADD CONSTRAINT "search_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_progress" ADD CONSTRAINT "plan_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

