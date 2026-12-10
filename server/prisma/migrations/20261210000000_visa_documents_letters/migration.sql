-- Виза и документы, гайды по мотивационному письму/портфолио: новые таблицы,
-- ничего существующего не меняют.

CREATE TABLE "visa_info" (
    "country_slug" TEXT NOT NULL,
    "visa_type" TEXT NOT NULL,
    "where_to_apply" TEXT NOT NULL,
    "processing_time" TEXT NOT NULL,
    "fee_usd" INTEGER,
    "apply_months_before" INTEGER NOT NULL,
    "financial_proof_usd" INTEGER,
    "official_url" TEXT NOT NULL,
    "notes" TEXT,
    "is_demo_data" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),

    CONSTRAINT "visa_info_pkey" PRIMARY KEY ("country_slug")
);

CREATE TABLE "visa_steps" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "country_slug" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "visa_steps_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "document_templates" (
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "how_to_get" TEXT NOT NULL,
    "guide_slug" TEXT,

    CONSTRAINT "document_templates_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "country_documents" (
    "country_slug" TEXT NOT NULL,
    "document_key" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,

    CONSTRAINT "country_documents_pkey" PRIMARY KEY ("country_slug", "document_key")
);

CREATE TABLE "checklist_progress" (
    "user_id" UUID NOT NULL,
    "checklist_type" TEXT NOT NULL,
    "country_slug" TEXT NOT NULL,
    "item_key" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),

    CONSTRAINT "checklist_progress_pkey" PRIMARY KEY ("user_id", "checklist_type", "country_slug", "item_key")
);

CREATE TABLE "letter_drafts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "target_country_slug" TEXT,
    "target_university" TEXT,
    "answers" JSONB NOT NULL DEFAULT '{}',
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),

    CONSTRAINT "letter_drafts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_visa_steps_country" ON "visa_steps"("country_slug");
CREATE INDEX "idx_letter_drafts_user" ON "letter_drafts"("user_id");

ALTER TABLE "visa_info" ADD CONSTRAINT "visa_info_country_slug_fkey"
    FOREIGN KEY ("country_slug") REFERENCES "countries"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "visa_steps" ADD CONSTRAINT "visa_steps_country_slug_fkey"
    FOREIGN KEY ("country_slug") REFERENCES "visa_info"("country_slug") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "country_documents" ADD CONSTRAINT "country_documents_country_slug_fkey"
    FOREIGN KEY ("country_slug") REFERENCES "countries"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "country_documents" ADD CONSTRAINT "country_documents_document_key_fkey"
    FOREIGN KEY ("document_key") REFERENCES "document_templates"("key") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "checklist_progress" ADD CONSTRAINT "checklist_progress_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "letter_drafts" ADD CONSTRAINT "letter_drafts_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
