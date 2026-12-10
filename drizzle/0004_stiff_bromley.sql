CREATE TYPE "public"."music_slot" AS ENUM('questions', 'teamOverview', 'podium', 'speedPodium', 'corrections', 'ultimateWinner');--> statement-breakpoint
CREATE TABLE "quiz_songs" (
	"quiz_id" uuid NOT NULL,
	"slot" "music_slot" NOT NULL,
	"song_id" uuid NOT NULL,
	CONSTRAINT "quiz_songs_quiz_id_slot_song_id_pk" PRIMARY KEY("quiz_id","slot","song_id")
);
--> statement-breakpoint
CREATE TABLE "songs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"title" varchar(200) NOT NULL,
	"artist" varchar(200),
	"source" jsonb NOT NULL,
	"start_seconds" integer DEFAULT 0 NOT NULL,
	"duration_seconds" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "songs_start_non_negative" CHECK ("songs"."start_seconds" >= 0)
);
--> statement-breakpoint
ALTER TABLE "quiz_songs" ADD CONSTRAINT "quiz_songs_quiz_id_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_songs" ADD CONSTRAINT "quiz_songs_song_id_songs_id_fk" FOREIGN KEY ("song_id") REFERENCES "public"."songs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "songs" ADD CONSTRAINT "songs_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quiz_songs_song_id_index" ON "quiz_songs" USING btree ("song_id");--> statement-breakpoint
CREATE INDEX "songs_owner_id_index" ON "songs" USING btree ("owner_id");