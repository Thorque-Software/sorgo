CREATE TYPE "public"."document_review_status" AS ENUM('pendiente', 'aprobado', 'rechazado');--> statement-breakpoint
ALTER TABLE "document_batches" ADD COLUMN "review_status" "document_review_status" DEFAULT 'pendiente' NOT NULL;--> statement-breakpoint
ALTER TABLE "document_batches" ADD COLUMN "reviewed_by" integer;--> statement-breakpoint
ALTER TABLE "document_batches" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "document_batches" ADD COLUMN "review_reason" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "review_reason" text;--> statement-breakpoint
ALTER TABLE "document_batches" ADD CONSTRAINT "document_batches_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;