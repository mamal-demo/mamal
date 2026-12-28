/**
 * Demo seed for معمل. Runs once, when the SQLite database is empty.
 * Delete data/mamal.db to get this state back.
 */
import { one, run, tx } from "./db.mjs";
import { hashPassword } from "./auth.mjs";
import { PW, users, tests, requests, bids, jobs, milestones, logs, reports, invoices, tickets, ticketMessages, activity, settings } from "./seed-data.mjs";

export function seedIfEmpty() {
  const n = one("SELECT COUNT(*) AS n FROM users").n;
  if (n > 0) return false;
  const hash = hashPassword(PW);
  tx(() => {
    for (const u of users) {
      run(
        `INSERT INTO users (id,name_ar,name_en,email,pass_hash,role,org_ar,org_en,city_ar,city_en,phone,status,joined,rating,reviews,about_ar,about_en,specialties,verified,logo)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        u[0], u[1], u[2], u[3], hash, u[4], u[5], u[6], u[7], u[8], u[9], u[10], u[11], u[12], u[13], u[14], u[15], u[16], u[17], u[18]
      );
    }
    for (const t of tests) run(`INSERT INTO tests VALUES (?,?,?,?,?,?,?,?,?,?,?)`, ...t);
    for (const r of requests) run(`INSERT INTO requests VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, ...r);
    for (const b of bids) run(`INSERT INTO bids VALUES (?,?,?,?,?,?,?,?,?,?)`, ...b);
    for (const j of jobs) run(`INSERT INTO jobs VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, ...j);
    for (const m of milestones) run(`INSERT INTO milestones VALUES (?,?,?,?,?,?,?,?,?,?,?)`, ...m);
    for (const l of logs) run(`INSERT INTO work_logs (id,job_id,date,task_ar,task_en,hours,billable,status,approved_at) VALUES (?,?,?,?,?,?,?,?,?)`, ...l);
    for (const r of reports) run(`INSERT INTO reports VALUES (?,?,?,?,?,?,?,?,?,?,?)`, ...r);
    for (const i of invoices) run(`INSERT INTO invoices VALUES (?,?,?,?,?,?,?,?)`, ...i);
    for (const t of tickets) run(`INSERT INTO tickets VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, ...t);
    for (const m of ticketMessages) run(`INSERT INTO ticket_messages VALUES (?,?,?,?,?,?)`, ...m);
    for (const a of activity) run(`INSERT INTO activity VALUES (?,?,?,?,?,?,?)`, ...a);
    for (const [k, v] of Object.entries(settings)) run(`INSERT INTO settings (key, value) VALUES (?, ?)`, k, JSON.stringify(v));
  });
  return true;
}
