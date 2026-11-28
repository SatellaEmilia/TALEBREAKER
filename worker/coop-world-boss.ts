import { UNIVERSAL_BOSS_MAX_HP } from "../src/game/coop.js";
import { CoopError } from "./coop-auth";

const BOSS_HEALTH_QUERY = "SELECT hp FROM coop_world_boss WHERE id = 1";
const FEED_LIMIT = 40;

type BossDamage = { playerName: string; damage: number };
type BossHit = BossDamage & { id: number };
type RoomVersion = { code: string; revision: number };

export function parseBossCursor(value: string | null) {
  if (value === null) return null;
  const cursor = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(cursor)) {
    throw new CoopError(400, "invalid_boss_cursor", "Use a valid hit ID to refresh the damage feed.");
  }
  return cursor;
}

export async function readBossHealth(db: D1Database) {
  const row = await db.prepare(BOSS_HEALTH_QUERY).first<{ hp: number }>();
  if (!row) throw new Error("World boss is missing");
  return row.hp;
}

export async function readWorldBoss(db: D1Database, after: number | null = null) {
  const feed = after === null
    ? `SELECT id, player_name, damage FROM (
        SELECT id, player_name, damage FROM coop_world_boss_hits ORDER BY id DESC LIMIT ?
      ) ORDER BY id`
    : "SELECT id, player_name, damage FROM coop_world_boss_hits WHERE id > ? ORDER BY id LIMIT ?";
  const row = await db.prepare(`
    SELECT hp, (
      SELECT json_group_array(json_object('id', id, 'playerName', player_name, 'damage', damage))
      FROM (${feed})
    ) AS hits FROM coop_world_boss WHERE id = 1
  `).bind(...(after === null ? [FEED_LIMIT] : [after, FEED_LIMIT])).first<{ hp: number; hits: string }>();
  if (!row) throw new Error("World boss is missing");
  return { hp: row.hp, maxHp: UNIVERSAL_BOSS_MAX_HP, hits: JSON.parse(row.hits) as BossHit[] };
}

export async function saveWorldBossAction(
  db: D1Database, room: RoomVersion, game: string, hp: number, hits: BossDamage[],
) {
  const saveRoom = db.prepare(`
    UPDATE coop_rooms SET game = ?, revision = revision + 1
    WHERE code = ? AND revision = ? AND (${BOSS_HEALTH_QUERY}) = ?
  `).bind(game, room.code, room.revision, hp);
  if (!hits.length) return (await saveRoom.run()).meta.changes === 1;

  // D1 batches are transactional. Each write depends on the preceding write's changes,
  // so a stale room revision or shared HP can never commit any part of a strike.
  const damage = hits.reduce((sum, hit) => sum + hit.damage, 0);
  const [result] = await db.batch([
    saveRoom,
    db.prepare(`
      INSERT INTO coop_world_boss_hits (player_name, damage)
      SELECT value ->> 'playerName', value ->> 'damage' FROM json_each(?)
      WHERE changes() = 1 ORDER BY CAST(key AS INTEGER)
    `).bind(JSON.stringify(hits)),
    db.prepare("UPDATE coop_world_boss SET hp = hp - ? WHERE id = 1 AND changes() > 0").bind(damage),
  ]);
  return result.meta.changes === 1;
}
