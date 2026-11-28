CREATE TYPE "public"."destino_estado" AS ENUM('pendiente', 'en_camino', 'llegado', 'completado');--> statement-breakpoint
ALTER TABLE "viaje_destinos" ADD COLUMN "estado" "destino_estado" DEFAULT 'pendiente' NOT NULL;--> statement-breakpoint
ALTER TABLE "viaje_destinos" ADD COLUMN "llegada_real" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "viaje_destinos" ADD COLUMN "completado_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "viajes" ADD COLUMN "salida_real" timestamp with time zone;