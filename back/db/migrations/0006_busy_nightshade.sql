CREATE TYPE "public"."document_batch_status" AS ENUM('queue', 'processing', 'done', 'failed');--> statement-breakpoint
CREATE TYPE "public"."document_entity_type" AS ENUM('driver', 'vehicle', 'trip', 'carrier', 'legajo');--> statement-breakpoint
CREATE TYPE "public"."document_review_status" AS ENUM('pendiente', 'aprobado', 'rechazado');--> statement-breakpoint
CREATE TYPE "public"."document_state" AS ENUM('detectado', 'observado', 'aprobado', 'rechazado');--> statement-breakpoint
CREATE TABLE "document_batches" (
	"id" serial PRIMARY KEY NOT NULL,
	"public_id" varchar(32) NOT NULL,
	"uploaded_by" integer NOT NULL,
	"entity_type" "document_entity_type" DEFAULT 'legajo' NOT NULL,
	"entity_id" integer,
	"referencia" varchar(255),
	"status" "document_batch_status" DEFAULT 'queue' NOT NULL,
	"file_count" integer NOT NULL,
	"page_count" integer NOT NULL,
	"files" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"raw_result" jsonb,
	"ocr_result" jsonb,
	"validation" jsonb,
	"usage" jsonb,
	"review_status" "document_review_status" DEFAULT 'pendiente' NOT NULL,
	"reviewed_by" integer,
	"reviewed_at" timestamp with time zone,
	"review_reason" text,
	"error" text,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "document_batches_public_id_unique" UNIQUE("public_id")
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"batch_id" integer NOT NULL,
	"tipo" varchar(30) NOT NULL,
	"pagina" integer NOT NULL,
	"confianza" real NOT NULL,
	"campos_ilegibles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"datos" jsonb NOT NULL,
	"vencido" boolean,
	"estado" "document_state" DEFAULT 'detectado' NOT NULL,
	"revisado_por" integer,
	"revisado_at" timestamp with time zone,
	"review_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "document_batches" ADD CONSTRAINT "document_batches_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_batches" ADD CONSTRAINT "document_batches_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_batch_id_document_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."document_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_revisado_por_users_id_fk" FOREIGN KEY ("revisado_por") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "document_batches_queue_idx" ON "document_batches" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "document_batches_user_idx" ON "document_batches" USING btree ("uploaded_by","created_at");--> statement-breakpoint
CREATE INDEX "document_batches_entity_idx" ON "document_batches" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "documents_batch_idx" ON "documents" USING btree ("batch_id");--> statement-breakpoint
CREATE INDEX "documents_tipo_idx" ON "documents" USING btree ("tipo");