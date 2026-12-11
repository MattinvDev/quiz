ALTER TABLE "games" ADD COLUMN "plot_twists" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "betting_open" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "quizzes" ADD COLUMN "plot_twists" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "wager" integer;--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "sabotage_vote_id" uuid;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_sabotage_vote_id_teams_id_fk" FOREIGN KEY ("sabotage_vote_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;