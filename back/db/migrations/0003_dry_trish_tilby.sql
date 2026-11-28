-- Las columnas que escribe el back (salida, llegada, borrado) se guardaban en UTC: se convierten con AT TIME ZONE 'UTC'.
-- `created_at` la completaba Postgres con now() en su hora local: la conversión por defecto ya la interpreta bien.
ALTER TABLE "transportes" ALTER COLUMN "deleted_at" SET DATA TYPE timestamp with time zone USING "deleted_at" AT TIME ZONE 'UTC';--> statement-breakpoint
ALTER TABLE "choferes" ALTER COLUMN "deleted_at" SET DATA TYPE timestamp with time zone USING "deleted_at" AT TIME ZONE 'UTC';--> statement-breakpoint
ALTER TABLE "vehiculos" ALTER COLUMN "deleted_at" SET DATA TYPE timestamp with time zone USING "deleted_at" AT TIME ZONE 'UTC';--> statement-breakpoint
ALTER TABLE "viaje_destinos" ALTER COLUMN "llegada_estimada" SET DATA TYPE timestamp with time zone USING "llegada_estimada" AT TIME ZONE 'UTC';--> statement-breakpoint
ALTER TABLE "viajes" ALTER COLUMN "salida_prevista" SET DATA TYPE timestamp with time zone USING "salida_prevista" AT TIME ZONE 'UTC';--> statement-breakpoint
ALTER TABLE "viajes" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "viajes" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "viajes" ALTER COLUMN "deleted_at" SET DATA TYPE timestamp with time zone USING "deleted_at" AT TIME ZONE 'UTC';--> statement-breakpoint
ALTER TABLE "documentos" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "documentos" ALTER COLUMN "created_at" SET DEFAULT now();
