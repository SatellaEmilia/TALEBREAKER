import { timingSafeEqual } from "node:crypto";
import { derivePasswordKey } from "./coop-password.js";

const SESSION_SECONDS = 30 * 24 * 60 * 60;
const GUEST_CLEANUP_AGE_MS = (SESSION_SECONDS + 24 * 60 * 60) * 1000;
const DUMMY_PASSWORD_HASH = "0".repeat(64);
const DUMMY_SALT = "0".repeat(32);
const encoder = new TextEncoder();

type AccountUser = { id: string; email: string; name: string };
export type CoopUser = (AccountUser & { isGuest: false }) | { id: string; email: null; name: string; isGuest: true };
type UserCredentials = AccountUser & { salt: string; password_hash: string };
export type RequestBody = Record<string, unknown>;

export class CoopError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string) {
  return Uint8Array.from(hex.match(/../g) ?? [], (byte) => parseInt(byte, 16));
}

function randomHex(length: number) {
  return toHex(crypto.getRandomValues(new Uint8Array(length)));
}

async function digest(value: string) {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}

async function hashPassword(password: string, salt: string) {
  return toHex(await derivePasswordKey(encoder.encode(password), fromHex(salt)));
}

function sessionCookieSettings(request: Request) {
  const url = new URL(request.url);
  const local = ["localhost", "127.0.0.1", "[::1]", "terminal.local"].includes(url.hostname);
  if (local && url.protocol === "http:") return { name: "talebreakers_coop", attributes: "Path=/api/coop" };
  return { name: "__Host-talebreakers_coop", attributes: "Path=/; Secure" };
}

function readSessionToken(request: Request) {
  const { name } = sessionCookieSettings(request);
  const cookies = request.headers.get("cookie")?.split(";") ?? [];
  const value = cookies.find((cookie) => cookie.trimStart().startsWith(name + "="))?.trim().slice(name.length + 1);
  return value && /^[a-f0-9]{64}$/.test(value) ? value : null;
}

export async function getCoopSessionHash(request: Request) {
  const token = readSessionToken(request);
  return token ? digest(token) : null;
}

function sessionCookie(request: Request, token: string, maxAge: number) {
  const { name, attributes } = sessionCookieSettings(request);
  return `${name}=${token}; ${attributes}; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`;
}

function createSession(db: D1Database, id: string, tokenHash: string) {
  return db.prepare(`
    INSERT INTO coop_sessions (token_hash, user_id, expires_at)
    SELECT ?, id, ? FROM coop_users WHERE id = ?
  `).bind(tokenHash, Date.now() + SESSION_SECONDS * 1000, id);
}

async function previousSession(db: D1Database, request: Request, afterCreatingUser?: string) {
  const token = readSessionToken(request);
  if (!token) return null;
  const tokenHash = await digest(token);
  if (!afterCreatingUser) return db.prepare("DELETE FROM coop_sessions WHERE token_hash = ?").bind(tokenHash);
  return db.prepare(`
    DELETE FROM coop_sessions WHERE token_hash = ? AND EXISTS (SELECT 1 FROM coop_users WHERE id = ?)
  `).bind(tokenHash, afterCreatingUser);
}

export async function getCoopUser(db: D1Database, request: Request): Promise<CoopUser | null> {
  const tokenHash = await getCoopSessionHash(request);
  if (!tokenHash) return null;
  const record = await db.prepare(`
    SELECT users.id, users.email, users.name, users.is_guest
    FROM coop_sessions AS sessions JOIN coop_users AS users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).bind(tokenHash, Date.now()).first<AccountUser & { is_guest: number }>();
  if (!record) return null;
  const { id, name, email, is_guest: isGuest } = record;
  return isGuest ? { id, name, email: null, isGuest: true } : { id, name, email, isGuest: false };
}

export function sourceAddress(request: Request) {
  return request.headers.get("cf-connecting-ip") ?? "local";
}

export async function limitAttempt(db: D1Database, subject: string, max: number, windowMs: number) {
  const key = await digest(subject);
  const now = Date.now();
  const record = await db.prepare(`
    INSERT INTO coop_rate_limits (key, attempts, expires_at) VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET
      attempts = CASE WHEN expires_at <= ? THEN 1 ELSE MIN(attempts + 1, ?) END,
      expires_at = CASE WHEN expires_at <= ? THEN excluded.expires_at ELSE expires_at END
    RETURNING attempts
  `).bind(key, now + windowMs, now, max + 1, now).first<{ attempts: number }>();
  if (!record || record.attempts > max) {
    throw new CoopError(429, "rate_limited", "Too many attempts. Please try again in a few minutes.");
  }
  if (record.attempts === 1) {
    await db.batch([
      db.prepare("DELETE FROM coop_rate_limits WHERE key IN (SELECT key FROM coop_rate_limits WHERE expires_at <= ? LIMIT 50)").bind(now),
      db.prepare("DELETE FROM coop_sessions WHERE token_hash IN (SELECT token_hash FROM coop_sessions WHERE expires_at <= ? LIMIT 50)").bind(now),
      db.prepare(`
        DELETE FROM coop_users WHERE id IN (
          SELECT id FROM coop_users
          WHERE is_guest = 1 AND created_at <= ?
            AND NOT EXISTS (SELECT 1 FROM coop_rooms WHERE host_id = coop_users.id OR guest_id = coop_users.id)
          LIMIT 25
        )
      `).bind(now - GUEST_CLEANUP_AGE_MS),
    ]);
  }
}

function credentials(body: RequestBody) {
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (email.length > 254 || !/^[^@\s\x00-\x1f]+@[^@\s\x00-\x1f]+\.[^@\s\x00-\x1f]+$/.test(email)) {
    throw new CoopError(400, "invalid_email", "Enter a valid email address.");
  }
  if (password.length < 4 || password.length > 128) {
    throw new CoopError(400, "invalid_password", "Use a password between 4 and 128 characters.");
  }
  return { email, password };
}

function displayName(body: RequestBody) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const nameLength = Array.from(name).length;
  if (nameLength < 2 || nameLength > 24 || /[\p{Cc}\p{Cf}]/u.test(name)) {
    throw new CoopError(400, "invalid_name", "Enter a display name between 2 and 24 characters.");
  }
  return name;
}

export async function registerCoopGuest(db: D1Database, request: Request, body: RequestBody) {
  const existing = await getCoopUser(db, request);
  if (existing) return { user: existing };
  const name = displayName(body);
  await limitAttempt(db, "guest:" + sourceAddress(request), 20, 600_000);

  const id = crypto.randomUUID();
  const token = randomHex(32);
  // The existing account schema requires credential fields. Guests keep only the
  // display name and a reserved identifier that cannot pass email validation.
  await db.batch([
    db.prepare(`
      INSERT INTO coop_users (id, email, name, salt, password_hash, created_at, is_guest)
      VALUES (?, ?, ?, '', '', ?, 1)
    `).bind(id, "guest:" + id, name, Date.now()),
    createSession(db, id, await digest(token)),
  ]);
  const user: CoopUser = { id, name, email: null, isGuest: true };
  return { user, cookie: sessionCookie(request, token, SESSION_SECONDS) };
}

export async function registerCoopUser(db: D1Database, request: Request, body: RequestBody) {
  const { email, password } = credentials(body);
  const name = displayName(body);
  await limitAttempt(db, "register:" + sourceAddress(request), 8, 600_000);

  const user: CoopUser = { id: crypto.randomUUID(), email, name, isGuest: false };
  const salt = randomHex(16);
  const token = randomHex(32);
  const [passwordHash, tokenHash, previous] = await Promise.all([
    hashPassword(password, salt), digest(token), previousSession(db, request, user.id),
  ]);
  const result = await db.batch([
    db.prepare(`
      INSERT INTO coop_users (id, email, name, salt, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING
    `).bind(user.id, email, name, salt, passwordHash, Date.now()),
    createSession(db, user.id, tokenHash),
    ...(previous ? [previous] : []),
  ]);
  if (result[0].meta.changes !== 1) throw new CoopError(409, "account_exists", "An account already uses this email. Sign in to continue.");
  return { user, cookie: sessionCookie(request, token, SESSION_SECONDS) };
}

export async function loginCoopUser(db: D1Database, request: Request, body: RequestBody) {
  const { email, password } = credentials(body);
  await limitAttempt(db, "login-address:" + sourceAddress(request), 40, 600_000);
  await limitAttempt(db, "login-account:" + email, 12, 600_000);
  const account = await db.prepare("SELECT id, email, name, salt, password_hash FROM coop_users WHERE email = ? AND is_guest = 0")
    .bind(email).first<UserCredentials>();
  const result = await hashPassword(password, account?.salt ?? DUMMY_SALT);
  const valid = timingSafeEqual(fromHex(result), fromHex(account?.password_hash ?? DUMMY_PASSWORD_HASH));
  if (!account || !valid) throw new CoopError(401, "invalid_login", "Email or password is incorrect.");

  const token = randomHex(32);
  const [tokenHash, previous] = await Promise.all([digest(token), previousSession(db, request)]);
  const insert = createSession(db, account.id, tokenHash);
  await db.batch(previous ? [previous, insert] : [insert]);
  return {
    user: { id: account.id, email: account.email, name: account.name, isGuest: false },
    cookie: sessionCookie(request, token, SESSION_SECONDS),
  };
}

export async function logoutCoopUser(db: D1Database, request: Request) {
  const tokenHash = await getCoopSessionHash(request);
  if (tokenHash) {
    const result = await db.prepare(`
      DELETE FROM coop_sessions WHERE token_hash = ? AND NOT EXISTS (
        SELECT 1 FROM coop_users AS users WHERE users.id = coop_sessions.user_id AND users.is_guest = 1
          AND EXISTS (SELECT 1 FROM coop_rooms WHERE host_id = users.id OR guest_id = users.id)
      )
    `).bind(tokenHash).run();
    if (result.meta.changes === 0 && await getCoopUser(db, request)) {
      throw new CoopError(409, "guest_in_room", "Leave your room before ending this guest session.");
    }
  }
  return sessionCookie(request, "", 0);
}
