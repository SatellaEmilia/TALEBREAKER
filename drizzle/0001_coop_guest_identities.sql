ALTER TABLE `coop_users` ADD `is_guest` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX `coop_users_guest_age` ON `coop_users` (`is_guest`,`created_at`);