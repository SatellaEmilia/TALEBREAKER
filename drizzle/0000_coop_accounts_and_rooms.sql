CREATE TABLE `coop_rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`attempts` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `coop_rate_limits_expiry` ON `coop_rate_limits` (`expires_at`);--> statement-breakpoint
CREATE TABLE `coop_rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`host_id` text NOT NULL,
	`host_name` text NOT NULL,
	`host_legend` text NOT NULL,
	`guest_id` text,
	`guest_name` text,
	`guest_legend` text,
	`revision` integer DEFAULT 1 NOT NULL,
	`game` text,
	FOREIGN KEY (`host_id`) REFERENCES `coop_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`guest_id`) REFERENCES `coop_users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coop_rooms_host_id_unique` ON `coop_rooms` (`host_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `coop_rooms_guest_id_unique` ON `coop_rooms` (`guest_id`);--> statement-breakpoint
CREATE TABLE `coop_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `coop_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `coop_sessions_expiry` ON `coop_sessions` (`expires_at`);--> statement-breakpoint
CREATE TABLE `coop_users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`salt` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coop_users_email_unique` ON `coop_users` (`email`);