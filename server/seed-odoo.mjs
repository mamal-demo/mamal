/**
 * Odoo seed — the same demo dataset, written into Odoo as real records.
 * Runs once: if the database already holds Mamal partners, it does nothing.
 */
import { store } from "./store.mjs";
import { hashPassword } from "./auth.mjs";
import { PW, users, tests, requests, bids, jobs, milestones, logs, reports, invoices, tickets, ticketMessages, activity, settings } from "./seed-data.mjs";

const U = (u) => ({
  id: u[0], name_ar: u[1], name_en: u[2], email: u[3], role: u[4], org_ar: u[5], org_en: u[6],
  city_ar: u[7], city_en: u[8], phone: u[9], status: u[10], joined: u[11], rating: u[12], reviews: u[13],
  about_ar: u[14], about_en: u[15], specialties: u[16], verified: u[17], logo: u[18]
});

const T = (t) => ({
  id: t[0], code: t[1], name_ar: t[2], name_en: t[3], category: t[4], unit_ar: t[5], unit_en: t[6],
  base_price: t[7], turnaround: t[8], desc_ar: t[9], desc_en: t[10]
});

const R = (r) => ({
  id: r[0], client_id: r[1], title_ar: r[2], title_en: r[3], sample_ar: r[4], sample_en: r[5],
  desc_ar: r[6], desc_en: r[7], test_ids: r[8], quantity: r[9], unit_ar: r[10], unit_en: r[11],
  deadline: r[12], budget_min: r[13], budget_max: r[14], city_ar: r[15], city_en: r[16],
  status: r[17], created_at: r[18]
});

const B = (b) => ({
  id: b[0], request_id: b[1], lab_id: b[2], amount: b[3], days: b[4], msg_ar: b[5], msg_en: b[6],
  milestones: b[7], status: b[8], created_at: b[9]
});

const J = (j) => ({
  id: j[0], request_id: j[1], client_id: j[2], lab_id: j[3], title_ar: j[4], title_en: j[5],
  status: j[6], value: j[7], started_at: j[8], due_at: j[9], progress: j[10], created_at: j[11]
});

const M = (m) => ({
  id: m[0], job_id: m[1], title_ar: m[2], title_en: m[3], amount: m[4], due_at: m[5],
  status: m[6], hours: m[7], scope_ar: m[8], scope_en: m[9], position: m[10]
});

const L = (l) => ({
  id: l[0], job_id: l[1], date: l[2], task_ar: l[3], task_en: l[4], hours: l[5],
  billable: l[6], status: l[7], approved_at: l[8]
});

const REP = (r) => ({
  id: r[0], job_id: r[1], title_ar: r[2], title_en: r[3], version: r[4], issued_at: r[5],
  status: r[6], summary_ar: r[7], summary_en: r[8], files: r[9], results: r[10]
});

const INV = (i) => ({
  id: i[0], job_id: i[1], number: i[2], issued_at: i[3], due_at: i[4], status: i[5], items: i[6], paid_at: i[7]
});

const TK = (t) => ({
  id: t[0], subject_ar: t[1], subject_en: t[2], category: t[3], priority: t[4], status: t[5],
  requester_id: t[6], assignee_ar: t[7], assignee_en: t[8], job_id: t[9], created_at: t[10], updated_at: t[11]
});

const TM = (m) => ({ id: m[0], ticket_id: m[1], author: m[2], body: m[3], body_en: m[4], created_at: m[5] });
const A = (a) => ({ id: a[0], job_id: a[1], request_id: a[2], kind: a[3], text_ar: a[4], text_en: a[5], created_at: a[6] });

export async function seedOdoo() {
  const s = await store();
  // Each collection is seeded only when it is empty, so a seed that is
  // interrupted (Odoo throttles bursts of RPC calls) can simply be re-run.
  const empty = async (coll) => (await coll.all()).length === 0;
  const done = [];

  const hash = hashPassword(PW);
  if (await empty(s.users)) {
    for (const u of users) await s.users.insert({ ...U(u), pass_hash: hash });
    done.push("users");
  }
  if (await empty(s.tests)) {
    for (const t of tests) await s.tests.insert(T(t));
    done.push("tests");
  }
  for (const [k, v] of Object.entries(settings)) await s.settings.set(k, JSON.stringify(v));

  if (await empty(s.requests)) {
    for (const r of requests) await s.requests.insert(R(r));
    done.push("requests");
  }
  if (await empty(s.bids)) {
    for (const b of bids) await s.bids.insert(B(b));
    done.push("bids");
  }
  if (await empty(s.jobs)) {
    for (const j of jobs) await s.jobs.insert(J(j));
    done.push("jobs");
  }
  if (await empty(s.milestones)) {
    for (const m of milestones) await s.milestones.insert(M(m));
    done.push("milestones");
  }
  if (await empty(s.work_logs)) {
    for (const l of logs) await s.work_logs.insert(L(l));
    done.push("logs");
  }
  if (await empty(s.reports)) {
    for (const r of reports) await s.reports.insert(REP(r));
    done.push("reports");
  }
  if (await empty(s.invoices)) {
    for (const i of invoices) await s.invoices.insert(INV(i));
    done.push("invoices");
  }
  if (await empty(s.tickets)) {
    for (const t of tickets) await s.tickets.insert(TK(t));
    done.push("tickets");
  }
  if (await empty(s.ticket_messages)) {
    for (const m of ticketMessages) await s.ticket_messages.insert(TM(m));
    done.push("ticket messages");
  }
  if (await empty(s.activity)) {
    for (const a of activity) await s.activity.insert(A(a));
    done.push("activity");
  }
  return done;
}
