/**
 * Vercel serverless entry: every /api/<action> call lands here.
 * Same handlers as the Node server, no local state (records in Odoo,
 * sessions in a signed cookie when SESSION_SECRET is set).
 */
import { handlers } from "../server/api.mjs";
import { currentUser } from "../server/auth.mjs";

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return {}; }
}

export default async function handler(req, res) {
  const action = String(req.query.action || "").replace(/\/$/, "");
  const fn = handlers[action];
  if (!fn) return res.status(404).json({ error: "no-such-action", action });
  if (req.method !== "POST") return res.status(405).json({ error: "use-post" });

  const params = await readBody(req);
  const user = await currentUser(req);
  try {
    const result = await fn({ req, res, user }, params);
    if (result && result.token) {
      res.setHeader("Set-Cookie", `mamal_sid=${result.token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000; Secure`);
    }
    if (action === "signOut") {
      res.setHeader("Set-Cookie", "mamal_sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
    }
    return res.status(200).json({ result });
  } catch (err) {
    return res.status(400).json({ error: String(err.message || err) });
  }
}
