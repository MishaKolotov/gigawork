CREATE TABLE "blocked_companies" (
	"company" text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" serial PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"external_id" text NOT NULL,
	"norm_key" text NOT NULL,
	"company" text NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"salary" text,
	"location" text,
	"raw_text" text NOT NULL,
	"summary" text,
	"match_score" integer,
	"vibe_score" integer,
	"match_reasons" text,
	"red_flags" text,
	"status" text DEFAULT 'new' NOT NULL,
	"tg_message_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "jobs_source_external_id" ON "jobs" USING btree ("source","external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "jobs_norm_key" ON "jobs" USING btree ("norm_key");