/**
 * Store selection.
 *
 * With Odoo configured (ODOO_URL / ODOO_DB / ODOO_USER / ODOO_API_KEY) every
 * record the app reads or writes is an Odoo record and SQLite is never opened.
 * Without it, the zero-config SQLite file is used so the demo always runs.
 */
import { odooConfigured } from "./odoo.mjs";

let cached = null;

export async function store() {
  if (cached) return cached;
  if (odooConfigured()) {
    const { createOdooStore } = await import("./store-odoo.mjs");
    cached = createOdooStore();
  } else {
    const { createSqliteStore } = await import("./store-sqlite.mjs");
    cached = createSqliteStore();
  }
  return cached;
}

export const storeKind = () => (odooConfigured() ? "odoo" : "sqlite");
