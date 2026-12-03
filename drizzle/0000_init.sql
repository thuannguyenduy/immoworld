CREATE TABLE "benutzer" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"passwort_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "benutzer_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "darlehen" (
	"id" serial PRIMARY KEY NOT NULL,
	"objekt_id" integer NOT NULL,
	"bank" text NOT NULL,
	"darlehensnummer" text,
	"ursprungsbetrag" numeric(14, 2) NOT NULL,
	"auszahlung" date,
	"zinssatz" numeric(9, 6) NOT NULL,
	"anf_tilgung" numeric(9, 6),
	"rate_monat" numeric(14, 2) NOT NULL,
	"zinsbindung_bis" date,
	"restschuld" numeric(14, 2) NOT NULL,
	"restschuld_stichtag" date NOT NULL,
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "einheiten" (
	"id" serial PRIMARY KEY NOT NULL,
	"objekt_id" integer NOT NULL,
	"bezeichnung" text NOT NULL,
	"art" text DEFAULT 'wohnen' NOT NULL,
	"lage" text,
	"flaeche" numeric(10, 2),
	"zimmer" numeric(4, 1),
	"zielmiete" numeric(14, 2),
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grundschulden" (
	"id" serial PRIMARY KEY NOT NULL,
	"objekt_id" integer NOT NULL,
	"glaeubiger" text NOT NULL,
	"betrag" numeric(14, 2) NOT NULL,
	"rang" integer,
	"eingetragen_am" date,
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kalkulationen" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"adresse" text,
	"status" text DEFAULT 'offen' NOT NULL,
	"input" jsonb NOT NULL,
	"objekt_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kosten" (
	"id" serial PRIMARY KEY NOT NULL,
	"objekt_id" integer NOT NULL,
	"kategorie" text NOT NULL,
	"bezeichnung" text NOT NULL,
	"betrag" numeric(14, 2) NOT NULL,
	"intervall" text DEFAULT 'monatlich' NOT NULL,
	"umlagefaehig" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mietvertraege" (
	"id" serial PRIMARY KEY NOT NULL,
	"einheit_id" integer NOT NULL,
	"mieter" text NOT NULL,
	"kontakt" text,
	"beginn" date NOT NULL,
	"ende" date,
	"kaltmiete" numeric(14, 2) NOT NULL,
	"nebenkosten" numeric(14, 2) DEFAULT 0 NOT NULL,
	"umsatzsteuer" boolean DEFAULT false NOT NULL,
	"kaution" numeric(14, 2),
	"mietart" text DEFAULT 'fest' NOT NULL,
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "objekte" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kuerzel" text,
	"strasse" text,
	"plz" text,
	"ort" text,
	"typ" text DEFAULT 'MFH' NOT NULL,
	"baujahr" integer,
	"grundstuecksflaeche" numeric(10, 2),
	"kaufdatum" date,
	"kaufpreis" numeric(14, 2),
	"kaufnebenkosten" numeric(14, 2),
	"gebaeudeanteil" numeric(9, 6),
	"afa_satz" numeric(9, 6),
	"verkehrswert" numeric(14, 2),
	"verkehrswert_stichtag" date,
	"verwaltung" text,
	"status" text DEFAULT 'bestand' NOT NULL,
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sanierungen" (
	"id" serial PRIMARY KEY NOT NULL,
	"objekt_id" integer NOT NULL,
	"einheit_id" integer,
	"titel" text NOT NULL,
	"status" text DEFAULT 'geplant' NOT NULL,
	"budget" numeric(14, 2) DEFAULT 0 NOT NULL,
	"beginn" date,
	"ende" date,
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sanierungsposten" (
	"id" serial PRIMARY KEY NOT NULL,
	"sanierung_id" integer NOT NULL,
	"gewerk" text NOT NULL,
	"firma" text,
	"betrag" numeric(14, 2) NOT NULL,
	"datum" date,
	"steuerlich" text DEFAULT 'erhaltung' NOT NULL,
	"bezahlt" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sitzungen" (
	"token" text PRIMARY KEY NOT NULL,
	"benutzer_id" integer NOT NULL,
	"ablauf" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "zahlungen" (
	"id" serial PRIMARY KEY NOT NULL,
	"mietvertrag_id" integer NOT NULL,
	"monat" text NOT NULL,
	"betrag" numeric(14, 2) NOT NULL,
	"eingang" date,
	"notiz" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "darlehen" ADD CONSTRAINT "darlehen_objekt_id_objekte_id_fk" FOREIGN KEY ("objekt_id") REFERENCES "public"."objekte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "einheiten" ADD CONSTRAINT "einheiten_objekt_id_objekte_id_fk" FOREIGN KEY ("objekt_id") REFERENCES "public"."objekte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grundschulden" ADD CONSTRAINT "grundschulden_objekt_id_objekte_id_fk" FOREIGN KEY ("objekt_id") REFERENCES "public"."objekte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kalkulationen" ADD CONSTRAINT "kalkulationen_objekt_id_objekte_id_fk" FOREIGN KEY ("objekt_id") REFERENCES "public"."objekte"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kosten" ADD CONSTRAINT "kosten_objekt_id_objekte_id_fk" FOREIGN KEY ("objekt_id") REFERENCES "public"."objekte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mietvertraege" ADD CONSTRAINT "mietvertraege_einheit_id_einheiten_id_fk" FOREIGN KEY ("einheit_id") REFERENCES "public"."einheiten"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sanierungen" ADD CONSTRAINT "sanierungen_objekt_id_objekte_id_fk" FOREIGN KEY ("objekt_id") REFERENCES "public"."objekte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sanierungen" ADD CONSTRAINT "sanierungen_einheit_id_einheiten_id_fk" FOREIGN KEY ("einheit_id") REFERENCES "public"."einheiten"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sanierungsposten" ADD CONSTRAINT "sanierungsposten_sanierung_id_sanierungen_id_fk" FOREIGN KEY ("sanierung_id") REFERENCES "public"."sanierungen"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sitzungen" ADD CONSTRAINT "sitzungen_benutzer_id_benutzer_id_fk" FOREIGN KEY ("benutzer_id") REFERENCES "public"."benutzer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zahlungen" ADD CONSTRAINT "zahlungen_mietvertrag_id_mietvertraege_id_fk" FOREIGN KEY ("mietvertrag_id") REFERENCES "public"."mietvertraege"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "zahlung_vertrag_monat" ON "zahlungen" USING btree ("mietvertrag_id","monat");