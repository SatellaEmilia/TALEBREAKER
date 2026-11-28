import {
  createCoopPracticeRun, createCoopRun, coopReducer, getCoopView, getCoopUniversalBossHits, syncCoopUniversalBoss, UNIVERSAL_BOSS_FLOOR,
} from "../src/game/coop.js";
import { CLASSES, DIFFICULTIES, MAX_FLOORS } from "../src/game/engine.js";
import { createSoloPracticeRun } from "../src/game/practice.js";
import {
  CoopError, getCoopSessionHash, getCoopUser, limitAttempt, loginCoopUser, logoutCoopUser,
  registerCoopGuest, registerCoopUser, sourceAddress,
  type CoopUser, type RequestBody,
} from "./coop-auth";
import { parseBossCursor, readBossHealth, readWorldBoss, saveWorldBossAction } from "./coop-world-boss";

const BASE = "/api/coop";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_BODY_BYTES = 4096;
const DEFAULT_LEGEND = "hanuman";
const BOSS_ACTION_ATTEMPTS = 4;
const POLL_HEADERS = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const GUEST_SESSION_CHECK = `(? = 0 OR EXISTS (
  SELECT 1 FROM coop_sessions WHERE token_hash = ? AND user_id = ? AND expires_at > ?
))`;

type RoomRow = {
  code: string;
  host_id: string;
  host_name: string;
  host_legend: string;
  guest_id: string | null;
  guest_name: string | null;
  guest_legend: string | null;
  revision: number;
  game: string | null;
};
type GameState = ReturnType<typeof createCoopRun> & { practice?: true };

function json(payload: unknown, status = 200, cookie?: string) {
  const headers = new Headers(POLL_HEADERS);
  if (cookie) headers.set("Set-Cookie", cookie);
  return Response.json(payload, { status, headers });
}

async function readBody(request: Request, url: URL): Promise<RequestBody> {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if ((origin && origin !== url.origin) || site === "cross-site" || site === "same-site") {
    throw new CoopError(403, "invalid_origin", "Open the game directly to continue.");
  }
  const mediaType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (mediaType !== "application/json") {
    throw new CoopError(415, "invalid_content_type", "Send a JSON request.");
  }
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES || !request.body) {
    throw new CoopError(400, "invalid_body", "The request is absent or too large.");
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let raw = "";
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new CoopError(400, "invalid_body", "The request is too large.");
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    const body: unknown = JSON.parse(raw + decoder.decode());
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Expected a JSON object");
    return body as RequestBody;
  } catch (error) {
    if (error instanceof CoopError) throw error;
    throw new CoopError(400, "invalid_body", "Send a valid JSON object.");
  } finally {
    reader.releaseLock();
  }
}

function requireAdmin(admin: boolean) {
  if (!admin) throw new CoopError(403, "admin_required", "Sign in with the authorized ChatGPT account to test stages.");
}

function practiceFloor(value: unknown) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > MAX_FLOORS) {
    throw new CoopError(400, "invalid_stage", "Choose a valid stage.");
  }
  return value;
}

function newSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0] || 1;
}

function inviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

function roomPlayers(room: RoomRow) {
  const players = [{ id: room.host_id, name: room.host_name, legendId: room.host_legend }];
  if (room.guest_id && room.guest_name && room.guest_legend) {
    players.push({ id: room.guest_id, name: room.guest_name, legendId: room.guest_legend });
  }
  return players;
}

async function roomPayload(db: D1Database, room: RoomRow | null, viewerId: string) {
  if (!room) return { room: null };
  const saved = room.game ? JSON.parse(room.game) as GameState : null;
  const boss = saved?.floor === UNIVERSAL_BOSS_FLOOR && !saved.practice ? await readWorldBoss(db) : null;
  const game = saved ? getCoopView(boss ? syncCoopUniversalBoss(saved, boss.hp) : saved, viewerId) : null;
  return {
    room: {
      code: room.code,
      hostId: room.host_id,
      revision: room.revision,
      players: roomPlayers(room),
      phase: room.game ? "playing" : "lobby",
      game,
    },
    ...(boss ? { boss } : {}),
  };
}

function currentRoom(db: D1Database, id: string) {
  return db.prepare("SELECT * FROM coop_rooms WHERE host_id = ? OR guest_id = ?").bind(id, id).first<RoomRow>();
}

async function roomResponse(db: D1Database, user: CoopUser, room?: RoomRow) {
  return json(await roomPayload(db, room ?? await currentRoom(db, user.id), user.id));
}

async function staleRoom(db: D1Database, user: CoopUser, room?: RoomRow | null) {
  return json({
    code: "stale_room",
    error: "The room changed. Check the latest state and try again.",
    ...await roomPayload(db, room === undefined ? await currentRoom(db, user.id) : room, user.id),
  }, 409);
}

async function createRoom(db: D1Database, request: Request, user: CoopUser, floor?: number) {
  function existingRoom(room: RoomRow) {
    if (floor !== undefined && (!room.game || !(JSON.parse(room.game) as GameState).practice)) {
      throw new CoopError(409, "practice_room_required", "Leave your current room before starting a practice expedition.");
    }
    return roomResponse(db, user, room);
  }

  const current = await currentRoom(db, user.id);
  if (current) return existingRoom(current);

  const player = { id: user.id, name: user.name, legendId: DEFAULT_LEGEND };
  const game = floor === undefined ? null : JSON.stringify(createCoopPracticeRun({ seed: newSeed(), player, floor }));
  const tokenHash = user.isGuest ? await getCoopSessionHash(request) : null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const code = inviteCode();
    const room = await db.prepare(`
      INSERT INTO coop_rooms (code, host_id, host_name, host_legend, game)
      SELECT ?, ?, ?, ?, ?
      WHERE NOT EXISTS (SELECT 1 FROM coop_rooms WHERE host_id = ? OR guest_id = ?)
        AND ${GUEST_SESSION_CHECK}
      ON CONFLICT DO NOTHING
      RETURNING *
    `).bind(code, user.id, user.name, DEFAULT_LEGEND, game, user.id, user.id,
      Number(user.isGuest), tokenHash, user.id, Date.now()).first<RoomRow>();
    if (room) return roomResponse(db, user, room);
    const existing = await currentRoom(db, user.id);
    if (existing) return existingRoom(existing);
    if (user.isGuest && !await getCoopUser(db, request)) {
      throw new CoopError(401, "sign_in_required", "Start a guest session or sign in to play online.");
    }
  }
  throw new CoopError(503, "invite_unavailable", "Could not create an invitation. Try again.");
}

async function joinRoom(db: D1Database, request: Request, user: CoopUser, body: RequestBody) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
    throw new CoopError(400, "invalid_code", "Enter an eight-character invite code.");
  }
  const existing = await currentRoom(db, user.id);
  if (existing?.code === code) return roomResponse(db, user, existing);
  if (existing) throw new CoopError(409, "already_in_room", "Leave your current room before joining another.");

  await limitAttempt(db, "join-address:" + sourceAddress(request), 60, 300_000);
  await limitAttempt(db, "join-user:" + user.id, 15, 300_000);
  const tokenHash = user.isGuest ? await getCoopSessionHash(request) : null;
  const room = await db.prepare(`
    UPDATE coop_rooms SET guest_id = ?, guest_name = ?, guest_legend = ?, revision = revision + 1
    WHERE code = ? AND guest_id IS NULL AND game IS NULL
      AND NOT EXISTS (SELECT 1 FROM coop_rooms WHERE host_id = ? OR guest_id = ?)
      AND ${GUEST_SESSION_CHECK}
    RETURNING *
  `).bind(user.id, user.name, DEFAULT_LEGEND, code, user.id, user.id,
    Number(user.isGuest), tokenHash, user.id, Date.now()).first<RoomRow>();
  if (room) return roomResponse(db, user, room);

  const current = await currentRoom(db, user.id);
  if (current?.code === code) return roomResponse(db, user, current);
  if (current) throw new CoopError(409, "already_in_room", "Leave your current room before joining another.");
  if (user.isGuest && !await getCoopUser(db, request)) {
    throw new CoopError(401, "sign_in_required", "Start a guest session or sign in to play online.");
  }
  const existingCode = await db.prepare("SELECT code FROM coop_rooms WHERE code = ?").bind(code).first();
  if (existingCode) throw new CoopError(409, "room_full", "This room already has two players or has started.");
  throw new CoopError(404, "room_not_found", "No room matches this invite code.");
}

function parseAction(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new CoopError(400, "invalid_action", "Choose a game action.");
  }
  const action = value as RequestBody;
  const target = typeof action.target === "string" ? action.target : undefined;
  switch (action.type) {
    case "PLAY_CARD":
      if (typeof action.uid === "string") return { type: action.type, uid: action.uid, target };
      break;
    case "USE_POTION":
    case "DISCARD_POTION":
      if (typeof action.slot === "number" && Number.isInteger(action.slot) && action.slot >= 0 && action.slot <= 2) {
        return { type: action.type, slot: action.slot, target };
      }
      break;
    case "CHOOSE_REWARD":
      if (typeof action.cardId === "string") return { type: action.type, cardId: action.cardId };
      break;
    case "CHOOSE_RELIC":
      if (typeof action.relicId === "string") return { type: action.type, relicId: action.relicId };
      break;
    case "CAMP_UPGRADE":
      if (typeof action.uid === "string") return { type: action.type, uid: action.uid };
      break;
    case "END_TURN":
    case "SKIP_REWARD":
    case "CAMP_HEAL":
    case "LEAVE":
    case "GUARD_ALLY":
      return { type: action.type };
  }
  throw new CoopError(400, "invalid_action", "This action is unavailable.");
}

async function updateWorldBossRoom(
  db: D1Database, user: CoopUser, room: RoomRow, saved: GameState, action: ReturnType<typeof parseAction>,
) {
  for (let attempt = 0; attempt < BOSS_ACTION_ATTEMPTS; attempt += 1) {
    const hp = await readBossHealth(db);
    const before = syncCoopUniversalBoss(saved, hp);
    const next = coopReducer(before, user.id, action);
    if (next === before) {
      if (before.phase !== saved.phase) return staleRoom(db, user);
      throw new CoopError(409, "action_unavailable", "You cannot take that action right now.");
    }
    const hits = getCoopUniversalBossHits(before, next);
    if (await saveWorldBossAction(db, room, JSON.stringify(next), hp, hits)) return roomResponse(db, user);

    const current = await currentRoom(db, user.id);
    if (current?.code !== room.code || current.revision !== room.revision) return staleRoom(db, user, current);
  }
  return staleRoom(db, user);
}

async function updateRoom(
  db: D1Database, user: CoopUser, room: RoomRow, command: string, body: RequestBody, admin: boolean,
) {
  let mutation: D1PreparedStatement;
  switch (command) {
    case "legend": {
      if (room.game) throw new CoopError(409, "game_started", "The expedition has already started.");
      const legend = body.legendId;
      if (typeof legend !== "string" || !Object.hasOwn(CLASSES, legend)) {
        throw new CoopError(400, "invalid_legend", "Choose a valid legend.");
      }
      const column = room.host_id === user.id ? "host_legend" : "guest_legend";
      mutation = db.prepare(`UPDATE coop_rooms SET ${column} = ?, revision = revision + 1 WHERE code = ? AND revision = ?`)
        .bind(legend, room.code, room.revision);
      break;
    }
    case "start": {
      if (room.host_id !== user.id) throw new CoopError(403, "host_only", "Only the host can start the expedition.");
      if (room.game) return roomResponse(db, user, room);
      if (!room.guest_id) throw new CoopError(409, "friend_required", "Wait for your friend to join.");
      const game = createCoopRun({ seed: newSeed(), players: roomPlayers(room) });
      mutation = db.prepare("UPDATE coop_rooms SET game = ?, revision = revision + 1 WHERE code = ? AND revision = ?")
        .bind(JSON.stringify(game), room.code, room.revision);
      break;
    }
    case "jump": {
      requireAdmin(admin);
      if (body.code !== room.code || body.revision !== room.revision) return staleRoom(db, user);
      const saved = room.game ? JSON.parse(room.game) as GameState : null;
      if (room.host_id !== user.id || !saved?.practice) {
        throw new CoopError(409, "practice_room_required", "Stage jumps are available in your practice expedition.");
      }
      const game = createCoopPracticeRun({ seed: saved.seed, player: roomPlayers(room)[0], floor: practiceFloor(body.floor) });
      mutation = db.prepare("UPDATE coop_rooms SET game = ?, revision = revision + 1 WHERE code = ? AND revision = ?")
        .bind(JSON.stringify(game), room.code, room.revision);
      break;
    }
    case "action": {
      if (body.code !== room.code || body.revision !== room.revision) return staleRoom(db, user);
      if (!room.game) throw new CoopError(409, "game_not_started", "Start the expedition first.");
      const before = JSON.parse(room.game) as GameState;
      const action = parseAction(body.action);
      if (before.practice) requireAdmin(admin);
      else if (before.floor === UNIVERSAL_BOSS_FLOOR) return updateWorldBossRoom(db, user, room, before, action);
      const next = coopReducer(before, user.id, action);
      if (next === before) throw new CoopError(409, "action_unavailable", "You cannot take that action right now.");
      mutation = db.prepare("UPDATE coop_rooms SET game = ?, revision = revision + 1 WHERE code = ? AND revision = ?")
        .bind(JSON.stringify(next), room.code, room.revision);
      break;
    }
    case "leave":
      if (room.game || !room.guest_id) {
        mutation = db.prepare("DELETE FROM coop_rooms WHERE code = ? AND revision = ?").bind(room.code, room.revision);
      } else if (room.host_id === user.id) {
        mutation = db.prepare(`
          UPDATE coop_rooms
          SET host_id = guest_id, host_name = guest_name, host_legend = guest_legend,
            guest_id = NULL, guest_name = NULL, guest_legend = NULL, revision = revision + 1
          WHERE code = ? AND revision = ?
        `).bind(room.code, room.revision);
      } else {
        mutation = db.prepare(`
          UPDATE coop_rooms SET guest_id = NULL, guest_name = NULL, guest_legend = NULL, revision = revision + 1
          WHERE code = ? AND revision = ?
        `).bind(room.code, room.revision);
      }
      break;
    default:
      throw new CoopError(404, "not_found", "This endpoint is unavailable.");
  }
  const result = await mutation.run();
  if (result.meta.changes !== 1) return staleRoom(db, user);
  return roomResponse(db, user);
}

export function isCoopApiPath(path: string) {
  return path === BASE || path.startsWith(BASE + "/");
}

export async function handleCoopApi(request: Request, db?: D1Database, adminEmail?: string): Promise<Response> {
  // Sites dispatch supplies authenticated identity headers on the hosted app.
  const authorizedEmail = adminEmail?.trim().toLowerCase();
  const signedIn = Boolean(request.headers.get("oai-authenticated-user-id"));
  const admin = Boolean(authorizedEmail && signedIn &&
    request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase() === authorizedEmail);
  const url = new URL(request.url);
  const path = url.pathname.slice(BASE.length);
  try {
    if (path === "/solo-practice") {
      if (request.method === "GET") return json({ admin, signedIn });
      if (request.method !== "POST") throw new CoopError(405, "method_not_allowed", "This method is unavailable.");
      requireAdmin(admin);
      if (!db) throw new CoopError(503, "service_unavailable", "Player accounts are temporarily unavailable.");
      if (!await getCoopUser(db, request)) {
        throw new CoopError(401, "sign_in_required", "Start a guest session or sign in to test a stage.");
      }
      const { floor, classId, difficulty } = await readBody(request, url);
      if (typeof classId !== "string" || !Object.hasOwn(CLASSES, classId) ||
        typeof difficulty !== "string" || !Object.hasOwn(DIFFICULTIES, difficulty)) {
        throw new CoopError(400, "invalid_practice_setup", "Choose a legend and difficulty.");
      }
      const run = createSoloPracticeRun({ seed: newSeed(), floor: practiceFloor(floor), classId, difficulty });
      return json({ run });
    }
    if (!db) throw new CoopError(503, "service_unavailable", "Online co-op is temporarily unavailable.");
    if (request.method === "GET" && path === "/session") {
      const user = await getCoopUser(db, request);
      return json({ user, admin, ...(user ? await roomPayload(db, await currentRoom(db, user.id), user.id) : { room: null }) });
    }
    if (request.method === "GET" && (path === "/room" || path === "/boss")) {
      const user = await getCoopUser(db, request);
      if (!user) throw new CoopError(401, "sign_in_required", "Sign in to play online.");
      if (path === "/boss") {
        const after = parseBossCursor(url.searchParams.get("after"));
        return json({ boss: await readWorldBoss(db, after) });
      }
      return await roomResponse(db, user);
    }
    if (request.method !== "POST") throw new CoopError(405, "method_not_allowed", "This method is unavailable.");

    const body = await readBody(request, url);
    if (path === "/guest") {
      const { user, cookie } = await registerCoopGuest(db, request, body);
      return json({ user, ...await roomPayload(db, await currentRoom(db, user.id), user.id) }, 200, cookie);
    }
    if (path === "/register" || path === "/login") {
      const current = await getCoopUser(db, request);
      if (current?.isGuest) {
        if (await currentRoom(db, current.id)) {
          throw new CoopError(409, "guest_in_room", "Leave your guest room or use another browser to sign in.");
        }
        throw new CoopError(409, "guest_session_active", "End your guest session before signing in or creating an account.");
      }
      const { user, cookie } = path === "/register"
        ? await registerCoopUser(db, request, body)
        : await loginCoopUser(db, request, body);
      return json({ user, ...await roomPayload(db, await currentRoom(db, user.id), user.id) }, 200, cookie);
    }
    if (path === "/logout") {
      const cookie = await logoutCoopUser(db, request);
      return json({ user: null, room: null }, 200, cookie);
    }

    const user = await getCoopUser(db, request);
    if (!user) throw new CoopError(401, "sign_in_required", "Sign in to play online.");
    if (path === "/room/create") return await createRoom(db, request, user);
    if (path === "/room/join") return await joinRoom(db, request, user, body);
    if (path === "/room/practice") {
      requireAdmin(admin);
      return await createRoom(db, request, user, practiceFloor(body.floor));
    }
    const command = path.match(/^\/room\/(legend|start|action|jump|leave)$/)?.[1];
    if (!command) throw new CoopError(404, "not_found", "This endpoint is unavailable.");
    const room = await currentRoom(db, user.id);
    if (!room && command === "leave") return json({ room: null });
    if (!room) throw new CoopError(404, "room_not_found", "Create or join a room first.");
    if (body.code !== undefined && body.code !== room.code) return await staleRoom(db, user);
    return await updateRoom(db, user, room, command, body, admin);
  } catch (error) {
    if (error instanceof CoopError) return json({ code: error.code, error: error.message }, error.status);
    console.error("Co-op request failed", { path, type: error instanceof Error ? error.name : "unknown" });
    return json({ code: "service_error", error: "Online co-op could not complete this request. Try again." }, 500);
  }
}
