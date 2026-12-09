-- AlterTable: add optional cover photo URL to universities.
-- Nullable, so existing rows stay valid without a default/backfill.
ALTER TABLE "universities"
  ADD COLUMN "image_url" TEXT;
