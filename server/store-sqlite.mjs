/**
 * SQLite store — the default, zero-config backend.
 *
 * Rows keep the exact column names the rest of the app already speaks
 * (client_id, title_ar, base_price …), so the Odoo store can hand back
 * the same shapes and every screen works against either backend.
 */
import { all, one, run, db } from "./db.mjs";

const cols = (table) => all(`PRAGMA table_info(${table})`).map((c) => c.name);

function insertRow(table, row) {
  const keys = Object.keys(row).filter((k) => row[k] !== undefined);
  const sql = `INSERT INTO ${table} (${keys.join(",")}) VALUES (${keys.map(() => "?").join(",")})`;
  run(sql, ...keys.map((k) => row[k]));
  return row;
}

function updateRow(table, id, patch) {
  const keys = Object.keys(patch).filter((k) => patch[k] !== undefined);
  if (!keys.length) return { ...one(`SELECT * FROM ${table} WHERE id = ?`, id) };
  run(`UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`, ...keys.map((k) => patch[k]), id);
  return { ...one(`SELECT * FROM ${table} WHERE id = ?`, id) };
}

const table = (name, key = "id") => ({
  all: async () => all(`SELECT * FROM ${name}`).map((r) => ({ ...r })),
  byId: async (id) => { const r = one(`SELECT * FROM ${name} WHERE ${key} = ?`, id); return r ? { ...r } : null; },
  insert: async (row) => insertRow(name, row),
  update: async (id, patch) => updateRow(name, id, patch)
});

export function createSqliteStore() {
  return {
    kind: "sqlite",
    users: {
      ...table("users"),
      byEmail: async (email) => {
        const r = one("SELECT * FROM users WHERE lower(email) = lower(?)", String(email || "").trim());
        return r ? { ...r } : null;
      }
    },
    tests: table("tests"),
    requests: table("requests"),
    bids: table("bids"),
    jobs: table("jobs"),
    milestones: table("milestones"),
    work_logs: table("work_logs"),
    reports: table("reports"),
    invoices: table("invoices"),
    tickets: table("tickets"),
    ticket_messages: table("ticket_messages"),
    activity: table("activity"),
    settings: {
      all: async () => {
        const out = {};
        for (const r of all("SELECT key, value FROM settings")) out[r.key] = r.value;
        return out;
      },
      set: async (key, value) => {
        run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
      }
    },
    columns: cols,
    raw: db
  };
}
