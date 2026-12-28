/**
 * Odoo JSON-RPC client — no dependencies, Node's fetch only.
 *
 * Config comes from the environment so the same code runs against a trial
 * database, a customer database, or nothing at all (SQLite fallback):
 *
 *   ODOO_URL=https://mamal.odoo.com
 *   ODOO_DB=mamal
 *   ODOO_USER=kholoudahmedll88@gmail.com
 *   ODOO_API_KEY=...            (or ODOO_PASSWORD=...)
 *
 * Everything the app stores lives in Odoo when these are set; see
 * server/store-odoo.mjs for the model mapping and ODOO.md for the write-up.
 */

export function odooConfig() {
  const url = (process.env.ODOO_URL || "").replace(/\/+$/, "");
  const db = process.env.ODOO_DB || "";
  const user = process.env.ODOO_USER || "";
  const secret = process.env.ODOO_API_KEY || process.env.ODOO_PASSWORD || "";
  if (!url || !db || !user || !secret) return null;
  return { url, db, user, secret };
}

export const odooConfigured = () => !!odooConfig();

let cachedUid = 0;
let cachedFor = "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(payload, attempt = 0) {
  const cfg = odooConfig();
  if (!cfg) throw new Error("odoo-not-configured");
  const res = await fetch(`${cfg.url}/jsonrpc`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", method: "call", params: payload, id: Date.now() })
  });
  // Odoo SaaS throttles bursts of RPC calls (429). Back off and retry rather
  // than failing a seed halfway through.
  if ((res.status === 429 || res.status === 503) && attempt < 7) {
    const retryAfter = Number(res.headers.get("retry-after") || 0);
    const wait = retryAfter ? retryAfter * 1000 : Math.min(2000 * 2 ** attempt, 30000);
    await sleep(wait);
    return post(payload, attempt + 1);
  }
  if (!res.ok) throw new Error(`odoo-http-${res.status}`);
  const body = await res.json();
  if (body.error) {
    const data = body.error.data || {};
    const msg = data.message || body.error.message || "odoo-error";
    const err = new Error(`odoo: ${msg}`);
    err.odoo = data;
    throw err;
  }
  return body.result;
}

/** Authenticate once per process; the uid is reused for every call. */
export async function uid() {
  const cfg = odooConfig();
  if (!cfg) throw new Error("odoo-not-configured");
  const key = `${cfg.url}|${cfg.db}|${cfg.user}|${cfg.secret}`;
  if (cachedUid && cachedFor === key) return cachedUid;
  const id = await post({ service: "common", method: "authenticate", args: [cfg.db, cfg.user, cfg.secret, {}] });
  if (!id) throw new Error("odoo-auth-failed");
  cachedUid = id;
  cachedFor = key;
  return id;
}

/** execute_kw against a model. */
export async function call(model, method, args = [], kwargs = {}) {
  const cfg = odooConfig();
  const id = await uid();
  return post({
    service: "object",
    method: "execute_kw",
    args: [cfg.db, id, cfg.secret, model, method, args, kwargs]
  });
}

export const searchRead = (model, domain = [], fields = [], extra = {}) =>
  call(model, "search_read", [domain], { fields, ...extra });

export const search = (model, domain = [], extra = {}) => call(model, "search", [domain], extra);
export const read = (model, ids, fields = []) => call(model, "read", [ids], { fields });
export const create = (model, vals) => call(model, "create", [vals]);
export const write = (model, ids, vals) => call(model, "write", [Array.isArray(ids) ? ids : [ids], vals]);
export const unlink = (model, ids) => call(model, "unlink", [Array.isArray(ids) ? ids : [ids]]);

export async function version() {
  const cfg = odooConfig();
  if (!cfg) throw new Error("odoo-not-configured");
  return post({ service: "common", method: "version", args: [] });
}

/* ---------------------------------------------------------------- */
/* marker blocks: Odoo has no room for the extra fields the app needs,
   so each record carries a small JSON block in its description/comment. */

export const block = (tag, data) => `[MAMAL:${tag}]\n${JSON.stringify(data)}\n[/MAMAL:${tag}]`;

/* Odoo stores description/comment as HTML, so it escapes &, < and > inside the
   block. Undo that before parsing, or a name like "R&D" comes back as "R&amp;D". */
const unescapeHtml = (text) => String(text)
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
  .replace(/&#0?39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, "&");

export function readBlock(text, tag) {
  const m = new RegExp(`\\[MAMAL:${tag}\\]\\s*([\\s\\S]*?)\\s*\\[/MAMAL:${tag}\\]`).exec(String(text || ""));
  if (!m) return null;
  try { return JSON.parse(unescapeHtml(m[1])); } catch { return null; }
}

export const stripBlock = (text) => String(text || "").replace(/\[MAMAL:[A-Z]+\][\s\S]*?\[\/MAMAL:[A-Z]+\]/g, "").trim();

/** Keep a block up to date inside a free-text field, leaving other tags alone. */
export function withBlock(text, tag, data) {
  const re = new RegExp(`\\[MAMAL:${tag}\\][\\s\\S]*?\\[/MAMAL:${tag}\\]`, "g");
  const clean = String(text || "").replace(re, "").trim();
  return data ? `${clean}\n\n${block(tag, data)}`.trim() : clean;
}
