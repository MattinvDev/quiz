ALTER TABLE "answers" ALTER COLUMN "answer_index" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "answers" ADD COLUMN "seconds_used" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "answers" ADD COLUMN "is_correct" boolean NOT NULL;--> statement-breakpoint
ALTER TABLE "teams" DROP COLUMN "score";--> statement-breakpoint
ALTER TABLE "teams" DROP COLUMN "total_seconds_used";