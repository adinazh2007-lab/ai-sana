-- AlterTable: add optional profile fields to users (name + student data).
-- All columns are nullable, so existing rows stay valid without a default/backfill.
ALTER TABLE "users"
  ADD COLUMN "name" TEXT,
  ADD COLUMN "gpa" DOUBLE PRECISION,
  ADD COLUMN "ielts" DOUBLE PRECISION,
  ADD COLUMN "monthly_budget" INTEGER,
  ADD COLUMN "target_field" TEXT;
