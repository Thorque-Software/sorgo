CREATE TYPE "public"."grano" AS ENUM('Sorgo', 'Soja', 'Maiz', 'Trigo');--> statement-breakpoint
CREATE TYPE "public"."turno_estado" AS ENUM('ASIGNADO', 'INGRESADO');--> statement-breakpoint
CREATE TABLE "silo_dias" (
	"silo" integer NOT NULL,
	"fecha" varchar(10) NOT NULL,
	"habilitado" boolean NOT NULL,
	"apertura" varchar(5) NOT NULL,
	"cierre" varchar(5) NOT NULL,
	"cupo_maximo" integer NOT NULL,
	"darsenas" jsonb NOT NULL,
	CONSTRAINT "silo_dias_silo_fecha_pk" PRIMARY KEY("silo","fecha")
);
--> statement-breakpoint
CREATE TABLE "silos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "silos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"codigo" varchar(60) NOT NULL,
	"nombre" varchar(120) NOT NULL,
	"lat" double precision NOT NULL,
	"lon" double precision NOT NULL,
	"duracion_minutos" integer DEFAULT 30 NOT NULL,
	"darsenas_por_grano" jsonb,
	"cuenta" integer,
	CONSTRAINT "silos_codigo_unique" UNIQUE("codigo"),
	CONSTRAINT "silos_cuenta_unique" UNIQUE("cuenta")
);
--> statement-breakpoint
CREATE TABLE "turnos" (
	"turno_id" varchar(40) PRIMARY KEY NOT NULL,
	"silo" integer NOT NULL,
	"viaje_destino" integer,
	"cpe" varchar(11) NOT NULL,
	"chofer" varchar(120) NOT NULL,
	"patente" varchar(20) NOT NULL,
	"grano" "grano" NOT NULL,
	"fecha" varchar(10) NOT NULL,
	"fecha_salida_cpe" varchar(10) NOT NULL,
	"hora_salida_cpe" varchar(5) NOT NULL,
	"slot_inicio" varchar(5) NOT NULL,
	"slot_fin" varchar(5) NOT NULL,
	"darsena" integer NOT NULL,
	"qr_token" varchar(60) NOT NULL,
	"estado" "turno_estado" DEFAULT 'ASIGNADO' NOT NULL,
	"eta_minutos" integer NOT NULL,
	"hora_llegada_estimada" varchar(5) NOT NULL,
	"dia_llegada" integer NOT NULL,
	"reprogramaciones" integer DEFAULT 0 NOT NULL,
	"historial" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "turnos_viaje_destino_unique" UNIQUE("viaje_destino"),
	CONSTRAINT "turnos_qr_token_unique" UNIQUE("qr_token")
);
--> statement-breakpoint
ALTER TABLE "viaje_destinos" ADD COLUMN "silo" integer;--> statement-breakpoint
ALTER TABLE "viajes" ADD COLUMN "grano" "grano" DEFAULT 'Sorgo' NOT NULL;--> statement-breakpoint
ALTER TABLE "silo_dias" ADD CONSTRAINT "silo_dias_silo_silos_id_fk" FOREIGN KEY ("silo") REFERENCES "public"."silos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "silos" ADD CONSTRAINT "silos_cuenta_users_id_fk" FOREIGN KEY ("cuenta") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turnos" ADD CONSTRAINT "turnos_silo_silos_id_fk" FOREIGN KEY ("silo") REFERENCES "public"."silos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turnos" ADD CONSTRAINT "turnos_viaje_destino_viaje_destinos_id_fk" FOREIGN KEY ("viaje_destino") REFERENCES "public"."viaje_destinos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viaje_destinos" ADD CONSTRAINT "viaje_destinos_silo_silos_id_fk" FOREIGN KEY ("silo") REFERENCES "public"."silos"("id") ON DELETE no action ON UPDATE no action;