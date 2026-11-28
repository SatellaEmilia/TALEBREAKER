import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const coopUsers = sqliteTable("coop_users", {
  id: text().primaryKey().notNull(),
  email: text().unique().notNull(),
  name: text().notNull(),
  salt: text().notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: integer("created_at").notNull(),
  isGuest: integer("is_guest", { mode: "boolean" }).notNull().default(false),
}, (table) => [index("coop_users_guest_age").on(table.isGuest, table.createdAt)]);

export const coopSessions = sqliteTable("coop_sessions", {
  tokenHash: text("token_hash").primaryKey().notNull(),
  userId: text("user_id").notNull().references(() => coopUsers.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
}, (table) => [index("coop_sessions_expiry").on(table.expiresAt)]);

export const coopRooms = sqliteTable("coop_rooms", {
  code: text().primaryKey().notNull(),
  hostId: text("host_id").notNull().unique().references(() => coopUsers.id),
  hostName: text("host_name").notNull(),
  hostLegend: text("host_legend").notNull(),
  guestId: text("guest_id").unique().references(() => coopUsers.id),
  guestName: text("guest_name"),
  guestLegend: text("guest_legend"),
  revision: integer().notNull().default(1),
  game: text(),
});

export const coopRateLimits = sqliteTable("coop_rate_limits", {
  key: text().primaryKey().notNull(),
  attempts: integer().notNull(),
  expiresAt: integer("expires_at").notNull(),
}, (table) => [index("coop_rate_limits_expiry").on(table.expiresAt)]);

export const coopWorldBoss = sqliteTable("coop_world_boss", {
  id: integer().primaryKey().notNull(),
  hp: integer().notNull(),
}, (table) => [
  check("coop_world_boss_singleton", sql`${table.id} = 1`),
  check("coop_world_boss_health", sql`${table.hp} BETWEEN 0 AND 1000000000`),
]);

export const coopWorldBossHits = sqliteTable("coop_world_boss_hits", {
  id: integer().primaryKey({ autoIncrement: true }).notNull(),
  playerName: text("player_name").notNull(),
  damage: integer().notNull(),
}, (table) => [check("coop_world_boss_positive_damage", sql`${table.damage} > 0`)]);
