/**
 * SQLite for معمل — Node's built-in driver, no npm install.
 * One file on disk: data/mamal.db. Delete it to reset the demo.
 */
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
export const DB_PATH = process.env.MAMAL_DB || resolve(ROOT, "data/mamal.db");

mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name_ar TEXT, name_en TEXT, email TEXT UNIQUE, pass_hash TEXT,
  role TEXT, org_ar TEXT, org_en TEXT, city_ar TEXT, city_en TEXT, phone TEXT,
  status TEXT DEFAULT 'active', joined TEXT, rating REAL DEFAULT 0, reviews INTEGER DEFAULT 0,
  about_ar TEXT, about_en TEXT, specialties TEXT, verified INTEGER DEFAULT 0, logo TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tests (
  id TEXT PRIMARY KEY, code TEXT, name_ar TEXT, name_en TEXT, category TEXT,
  unit_ar TEXT, unit_en TEXT, base_price INTEGER, turnaround INTEGER, desc_ar TEXT, desc_en TEXT
);
CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY, client_id TEXT, title_ar TEXT, title_en TEXT, sample_ar TEXT, sample_en TEXT,
  desc_ar TEXT, desc_en TEXT, test_ids TEXT, quantity INTEGER, unit_ar TEXT, unit_en TEXT,
  deadline TEXT, budget_min INTEGER, budget_max INTEGER, city_ar TEXT, city_en TEXT,
  status TEXT DEFAULT 'open', created_at TEXT
);
CREATE TABLE IF NOT EXISTS bids (
  id TEXT PRIMARY KEY, request_id TEXT, lab_id TEXT, amount INTEGER, days INTEGER,
  msg_ar TEXT, msg_en TEXT, milestones TEXT, status TEXT DEFAULT 'sent', created_at TEXT
);
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY, request_id TEXT, client_id TEXT, lab_id TEXT, title_ar TEXT, title_en TEXT,
  status TEXT DEFAULT 'active', value INTEGER, started_at TEXT, due_at TEXT,
  progress INTEGER DEFAULT 0, created_at TEXT
);
CREATE TABLE IF NOT EXISTS milestones (
  id TEXT PRIMARY KEY, job_id TEXT, title_ar TEXT, title_en TEXT, amount INTEGER, due_at TEXT,
  status TEXT DEFAULT 'pending', hours REAL DEFAULT 0, scope_ar TEXT, scope_en TEXT, position INTEGER
);
CREATE TABLE IF NOT EXISTS work_logs (
  id TEXT PRIMARY KEY, job_id TEXT, date TEXT, task_ar TEXT, task_en TEXT, hours REAL,
  billable INTEGER DEFAULT 1, status TEXT DEFAULT 'pending', note TEXT, approved_at TEXT
);
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY, job_id TEXT, title_ar TEXT, title_en TEXT, version INTEGER,
  issued_at TEXT, status TEXT, summary_ar TEXT, summary_en TEXT, files TEXT, results TEXT
);
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY, job_id TEXT, number TEXT, issued_at TEXT, due_at TEXT,
  status TEXT DEFAULT 'due', items TEXT, paid_at TEXT
);
CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY, subject_ar TEXT, subject_en TEXT, category TEXT, priority TEXT,
  status TEXT DEFAULT 'open', requester_id TEXT, assignee_ar TEXT, assignee_en TEXT,
  job_id TEXT, created_at TEXT, updated_at TEXT
);
CREATE TABLE IF NOT EXISTS ticket_messages (
  id TEXT PRIMARY KEY, ticket_id TEXT, author TEXT, body TEXT, body_en TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS activity (
  id TEXT PRIMARY KEY, job_id TEXT, request_id TEXT, kind TEXT, text_ar TEXT, text_en TEXT, created_at TEXT
);
`);

export const one = (sql, ...args) => db.prepare(sql).get(...args);
export const all = (sql, ...args) => db.prepare(sql).all(...args);
export const run = (sql, ...args) => db.prepare(sql).run(...args);

export function tx(fn) {
  db.exec("BEGIN");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export const nowISO = () => new Date().toISOString();
export const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
