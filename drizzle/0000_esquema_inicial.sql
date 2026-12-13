CREATE TABLE "cargas" (
	"slug" text PRIMARY KEY NOT NULL,
	"cargada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categorias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"slug" text NOT NULL,
	"orden" integer GENERATED ALWAYS AS IDENTITY (sequence name "categorias_orden_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	CONSTRAINT "categorias_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "fotos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"obra_id" uuid,
	"orden" integer DEFAULT 0 NOT NULL,
	"ancho" integer NOT NULL,
	"alto" integer NOT NULL,
	"url480" text NOT NULL,
	"url960" text NOT NULL,
	"url1800" text NOT NULL,
	"alt" text,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingresos_fallidos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ingresos_fallidos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"origen" text NOT NULL,
	"en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "obras" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"titulo" text NOT NULL,
	"categoria_id" uuid NOT NULL,
	"descripcion" text,
	"medidas" text,
	"precio" integer,
	"estado" text NOT NULL,
	"stock" integer,
	"destacada" boolean DEFAULT false NOT NULL,
	"visible" boolean DEFAULT true NOT NULL,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "obras_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "fotos" ADD CONSTRAINT "fotos_obra_id_obras_id_fk" FOREIGN KEY ("obra_id") REFERENCES "public"."obras"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "obras" ADD CONSTRAINT "obras_categoria_id_categorias_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fotos_obra_idx" ON "fotos" USING btree ("obra_id");--> statement-breakpoint
CREATE INDEX "obras_categoria_idx" ON "obras" USING btree ("categoria_id");