CREATE TYPE "public"."user_role" AS ENUM('camionero', 'transporte', 'admin');--> statement-breakpoint
CREATE TYPE "public"."viaje_estado" AS ENUM('planificado', 'en_curso', 'finalizado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."documento_estado" AS ENUM('pendiente', 'vigente', 'por_vencer', 'vencido', 'rechazado');--> statement-breakpoint
CREATE TYPE "public"."documento_tipo" AS ENUM('dni', 'licencia_conducir', 'linti', 'art', 'cedula_tractor', 'cedula_acoplado', 'rto_vtv', 'seguro_automotor', 'ruta', 'cpe');--> statement-breakpoint
CREATE TABLE "transportes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "transportes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user" integer NOT NULL,
	"razon_social" varchar(120) NOT NULL,
	"cuit" varchar(11) NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "transportes_user_unique" UNIQUE("user"),
	CONSTRAINT "transportes_cuit_unique" UNIQUE("cuit")
);
--> statement-breakpoint
CREATE TABLE "choferes" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "choferes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user" integer NOT NULL,
	"cuenta" integer NOT NULL,
	"nombre" varchar(60) NOT NULL,
	"apellido" varchar(60) NOT NULL,
	"dni" varchar(8) NOT NULL,
	"cuit" varchar(11) NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "choferes_id_user_pk" PRIMARY KEY("id","user"),
	CONSTRAINT "choferes_id_unique" UNIQUE("id"),
	CONSTRAINT "choferes_cuenta_unique" UNIQUE("cuenta")
);
--> statement-breakpoint
CREATE TABLE "vehiculos" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "vehiculos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user" integer NOT NULL,
	"patente_tractor" varchar(7) NOT NULL,
	"patente_acoplado" varchar(7) NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "vehiculos_id_user_pk" PRIMARY KEY("id","user"),
	CONSTRAINT "vehiculos_id_unique" UNIQUE("id")
);
--> statement-breakpoint
CREATE TABLE "viaje_destinos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "viaje_destinos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"viaje" integer NOT NULL,
	"orden" integer NOT NULL,
	"nombre" varchar(120) NOT NULL,
	"lat" double precision NOT NULL,
	"lon" double precision NOT NULL,
	"distancia_metros" integer,
	"duracion_segundos" integer,
	"demora_transito_segundos" integer,
	"llegada_estimada" timestamp,
	CONSTRAINT "viaje_destinos_viaje_orden_unique" UNIQUE("viaje","orden")
);
--> statement-breakpoint
CREATE TABLE "viajes" (
	"id" integer GENERATED ALWAYS AS IDENTITY (sequence name "viajes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user" integer NOT NULL,
	"chofer" integer NOT NULL,
	"vehiculo" integer NOT NULL,
	"ctg" varchar(11),
	"estado" "viaje_estado" DEFAULT 'planificado' NOT NULL,
	"origen_nombre" varchar(120) NOT NULL,
	"origen_lat" double precision NOT NULL,
	"origen_lon" double precision NOT NULL,
	"salida_prevista" timestamp NOT NULL,
	"distancia_metros" integer,
	"duracion_segundos" integer,
	"demora_transito_segundos" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "viajes_id_user_pk" PRIMARY KEY("id","user"),
	CONSTRAINT "viajes_id_unique" UNIQUE("id")
);
--> statement-breakpoint
CREATE TABLE "documentos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "documentos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"tipo" "documento_tipo" NOT NULL,
	"estado" "documento_estado" DEFAULT 'pendiente' NOT NULL,
	"archivo" varchar(255) NOT NULL,
	"vencimiento" date,
	"motivo_rechazo" text,
	"chofer" integer,
	"vehiculo" integer,
	"viaje" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "documentos_un_solo_dueno" CHECK (num_nonnulls("documentos"."chofer", "documentos"."vehiculo", "documentos"."viaje") = 1)
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "role" "user_role" DEFAULT 'transporte' NOT NULL;--> statement-breakpoint
ALTER TABLE "transportes" ADD CONSTRAINT "transportes_user_users_id_fk" FOREIGN KEY ("user") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "choferes" ADD CONSTRAINT "choferes_user_users_id_fk" FOREIGN KEY ("user") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "choferes" ADD CONSTRAINT "choferes_cuenta_users_id_fk" FOREIGN KEY ("cuenta") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehiculos" ADD CONSTRAINT "vehiculos_user_users_id_fk" FOREIGN KEY ("user") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viaje_destinos" ADD CONSTRAINT "viaje_destinos_viaje_viajes_id_fk" FOREIGN KEY ("viaje") REFERENCES "public"."viajes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viajes" ADD CONSTRAINT "viajes_user_users_id_fk" FOREIGN KEY ("user") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viajes" ADD CONSTRAINT "viajes_chofer_choferes_id_fk" FOREIGN KEY ("chofer") REFERENCES "public"."choferes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viajes" ADD CONSTRAINT "viajes_vehiculo_vehiculos_id_fk" FOREIGN KEY ("vehiculo") REFERENCES "public"."vehiculos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_chofer_choferes_id_fk" FOREIGN KEY ("chofer") REFERENCES "public"."choferes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_vehiculo_vehiculos_id_fk" FOREIGN KEY ("vehiculo") REFERENCES "public"."vehiculos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_viaje_viajes_id_fk" FOREIGN KEY ("viaje") REFERENCES "public"."viajes"("id") ON DELETE no action ON UPDATE no action;