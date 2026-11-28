ALTER TABLE "silos" ADD COLUMN "capacidad_kg" integer DEFAULT 5000000 NOT NULL;--> statement-breakpoint
ALTER TABLE "silos" ADD COLUMN "stock_kg" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "viaje_destinos" ADD COLUMN "kg_a_descargar" integer;