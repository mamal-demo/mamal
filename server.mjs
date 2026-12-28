#!/usr/bin/env node
/**
 * معمل — one command, no install.
 *
 *   node server.mjs                        -> http://localhost:3100  (SQLite, seeded)
 *   ODOO_URL=… ODOO_DB=… ODOO_USER=… ODOO_API_KEY=… node server.mjs
 *                                          -> every record lives in Odoo
 *
 * Without Odoo configured the app keeps its data in data/mamal.db
 * (SQLite, Node's built-in driver). Delete that file to reset the demo.
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { handlers, runAutoApproval } from "./server/api.mjs";
import { currentUser, parseCookies } from "./server/auth.mjs";
import { odooConfigured } from "./server/odoo.mjs";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const PORT = Number(process.env.PORT || 3100);
const ODOO = odooConfigured();

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".md": "text/markdown; charset=utf-8"
};

let seeded = false;
let dbPath = "(odoo)";
let useOdoo = ODOO;

if (ODOO) {
  // Fail loudly rather than silently writing somewhere else: if the database
  // cannot be reached the app says so and drops to SQLite for the demo.
  try {
    const { version } = await import("./server/odoo.mjs");
    const v = await version();
    console.log(`  odoo reachable: ${process.env.ODOO_URL} · ${v.server_version}`);
  } catch (err) {
    console.error(`  ODOO NOT REACHABLE (${err.message}) — falling back to SQLite for this run`);
    delete process.env.ODOO_URL;
    delete process.env.ODOO_DB;
    delete process.env.ODOO_USER;
    delete process.env.ODOO_API_KEY;
    delete process.env.ODOO_PASSWORD;
    useOdoo = false;
  }
}

if (!useOdoo) {
  const { seedIfEmpty } = await import("./server/seed.mjs");
  const { DB_PATH } = await import("./server/db.mjs");
  seeded = seedIfEmpty();
  dbPath = DB_PATH;
} else {
  try {
    const { seedOdoo } = await import("./server/seed-odoo.mjs");
    seeded = await seedOdoo();
  } catch (err) {
    console.error("odoo seed skipped:", err.message);
  }
}

function json(res, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers
  });
  res.end(payload);
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return {}; }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    /* ---------------- API ---------------- */
    if (url.pathname.startsWith("/api/")) {
      const name = url.pathname.replace(/^\/api\//, "").replace(/\/$/, "");
      const handler = handlers[name];
      if (!handler) return json(res, 404, { error: "no-such-action", action: name });
      if (req.method !== "POST") return json(res, 405, { error: "use-post" });

      const params = await readBody(req);
      const user = await currentUser(req);
      const ctx = { req, res, user };
      try {
        const result = await handler(ctx, params);
        const headers = {};
        if (result && result.token) {
          headers["Set-Cookie"] = `mamal_sid=${result.token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`;
        }
        if (name === "signOut") headers["Set-Cookie"] = "mamal_sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0";
        return json(res, 200, { result }, headers);
      } catch (err) {
        return json(res, 400, { error: String(err.message || err) });
      }
    }

    /* ---------------- static ---------------- */
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith("/")) pathname += "index.html";
    const filePath = join(ROOT, normalize(pathname).replace(/^(\.\.[/\\])+/, ""));
    if (!filePath.startsWith(ROOT)) return res.writeHead(403).end("Forbidden");

    let target = filePath;
    try {
      const info = await stat(target);
      if (info.isDirectory()) target = join(target, "index.html");
    } catch {
      target = join(ROOT, "index.html");
    }
    const body = await readFile(target);
    res.writeHead(200, {
      "Content-Type": TYPES[extname(target).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    res.end(body);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain" }).end("Server error: " + err.message);
  }
});

// the 7-day rule keeps running while the server is up
setInterval(() => {
  runAutoApproval().catch(() => { /* the next read retries */ });
}, 60_000);

server.listen(PORT, () => {
  console.log(`\n  معمل — Mamal  ·  http://localhost:${PORT}`);
  console.log(`  store: ${useOdoo ? `Odoo (${process.env.ODOO_URL} · db ${process.env.ODOO_DB})` : `SQLite ${dbPath}`}${seeded ? "  (seeded with demo data)" : ""}`);
  console.log(`  demo accounts: noura.hassan@cu.edu.eg · labs@nile-analytical.com · admin@mamal.eg  (password mamal1234)\n`);
});
