/**
 * Passwords and sessions. Node crypto only, no storage of its own:
 * the session table is in process memory, users live in the store
 * (SQLite, or res.partner when Odoo is configured).
 */
import { randomBytes, scryptSync, timingSafeEqual, createHmac } from "node:crypto";
import { store } from "./store.mjs";

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function checkPassword(password, stored) {
  if (!stored || !String(stored).includes(":")) return false;
  const [salt, hash] = String(stored).split(":");
  const attempt = scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hash, "hex");
  return attempt.length === expected.length && timingSafeEqual(attempt, expected);
}

const sessions = new Map(); // token -> { userId, createdAt }, used when no secret is set

/** With SESSION_SECRET set, sessions are signed cookies and survive a restart
    (and a serverless cold start). Without it, they live in process memory. */
const SECRET = process.env.SESSION_SECRET || "";
const TTL_MS = 30 * 86400000;
const sign = (payload) => createHmac("sha256", SECRET).update(payload).digest("base64url");

export function createSession(userId) {
  if (SECRET) {
    const payload = Buffer.from(JSON.stringify({ u: userId, t: Date.now() })).toString("base64url");
    return `${payload}.${sign(payload)}`;
  }
  const token = randomBytes(24).toString("hex");
  sessions.set(token, { userId, createdAt: new Date().toISOString() });
  return token;
}

export function sessionUserId(token) {
  if (!token) return null;
  if (SECRET) {
    const [payload, mac] = String(token).split(".");
    if (!payload || !mac) return null;
    const expected = sign(payload);
    if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
    try {
      const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      if (!data.t || Date.now() - data.t > TTL_MS) return null;
      return data.u;
    } catch { return null; }
  }
  const hit = sessions.get(token);
  return hit ? hit.userId : null;
}

export function destroySession(token) {
  if (token) sessions.delete(token);
}

export function parseCookies(header = "") {
  const out = {};
  for (const part of String(header).split(";")) {
    const i = part.indexOf("=");
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

/** Demo identities used when nobody is signed in (the role switch). */
export const DEMO_BY_ROLE = { client: "usr-1", lab: "usr-2", admin: "usr-9" };

export async function currentUser(req) {
  const s = await store();
  const cookies = parseCookies(req.headers.cookie || "");
  const userId = sessionUserId(cookies.mamal_sid);
  if (userId) {
    const u = await s.users.byId(userId);
    if (u) return u;
  }
  const role = String(req.headers["x-mamal-role"] || "client");
  return (await s.users.byId(DEMO_BY_ROLE[role] || DEMO_BY_ROLE.client)) || null;
}
