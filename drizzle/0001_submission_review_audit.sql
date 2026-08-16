ALTER TABLE submissions ADD COLUMN reviewed_by_email TEXT;
--> statement-breakpoint
PRAGMA optimize;
