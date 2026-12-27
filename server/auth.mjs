/** Password hashing and sessions. Node crypto only. */
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { one, run, nowISO } from "./db.mjs";

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function checkPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const attempt = scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hash, "hex");
  return attempt.length === expected.length && timingSafeEqual(attempt, expected);
}

export function createSession(userId) {
  const token = randomBytes(24).toString("hex");
  run("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)", token, userId, nowISO());
  return token;
}

export function userForToken(token) {
  if (!token) return null;
  const row = one(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`, token);
  return row || null;
}

export function destroySession(token) {
  if (token) run("DELETE FROM sessions WHERE token = ?", token);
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

export function currentUser(req) {
  const cookies = parseCookies(req.headers.cookie || "");
  const signed = userForToken(cookies.mamal_sid);
  if (signed) return signed;
  const role = String(req.headers["x-mamal-role"] || "client");
  const id = DEMO_BY_ROLE[role] || DEMO_BY_ROLE.client;
  return one("SELECT * FROM users WHERE id = ?", id) || null;
}
