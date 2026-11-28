CREATE TABLE `coop_world_boss` (
	`id` integer PRIMARY KEY NOT NULL,
	`hp` integer NOT NULL,
	CONSTRAINT "coop_world_boss_singleton" CHECK("coop_world_boss"."id" = 1),
	CONSTRAINT "coop_world_boss_health" CHECK("coop_world_boss"."hp" BETWEEN 0 AND 1000000000)
);
--> statement-breakpoint
CREATE TABLE `coop_world_boss_hits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`player_name` text NOT NULL,
	`damage` integer NOT NULL,
	CONSTRAINT "coop_world_boss_positive_damage" CHECK("coop_world_boss_hits"."damage" > 0)
);
--> statement-breakpoint
INSERT INTO `coop_world_boss` (`id`, `hp`) VALUES (1, 1000000000);
