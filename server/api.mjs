/* ============================================================
   معمل API — every screen action lives here.
   The store behind it is either SQLite (default) or Odoo
   (server/store-odoo.mjs) depending on the environment, so the
   handlers below are written against records, not SQL.
   ============================================================ */
import { store, storeKind } from "./store.mjs";
import { hashPassword, checkPassword, createSession, destroySession, parseCookies } from "./auth.mjs";
import { nowISO, newId } from "./util.mjs";

const J = (v, fallback = null) => {
  try { return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};
const bi = (ar, en) => ({ ar: ar || "", en: en || en || ar || "" });
const byId = (list, id) => (list || []).find((x) => x.id === id) || null;

/** One consistent snapshot of every record the handlers work with. */
async function snap() {
  const s = await store();
  const [users, tests, requests, bids, jobs, milestones, work_logs, reports, invoices, tickets, ticket_messages, activity, settings] = await Promise.all([
    s.users.all(), s.tests.all(), s.requests.all(), s.bids.all(), s.jobs.all(), s.milestones.all(),
    s.work_logs.all(), s.reports.all(), s.invoices.all(), s.tickets.all(), s.ticket_messages.all(),
    s.activity.all(), s.settings.all()
  ]);
  return { s, d: { users, tests, requests, bids, jobs, milestones, work_logs, reports, invoices, tickets, ticket_messages, activity, settings } };
}

function settingsOf(d) {
  const out = {};
  for (const [k, v] of Object.entries(d.settings || {})) out[k] = J(v, v);
  return out;
}

function userShape(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: bi(u.name_ar, u.name_en),
    email: u.email,
    role: u.role,
    org: bi(u.org_ar, u.org_en),
    city: bi(u.city_ar, u.city_en),
    phone: u.phone,
    status: u.status,
    joined: u.joined,
    rating: u.rating,
    reviews: u.reviews,
    about: bi(u.about_ar, u.about_en),
    specialties: u.specialties ? String(u.specialties).split(",").filter(Boolean) : [],
    verified: !!u.verified,
    logo: u.logo
  };
}

const testShape = (t) => t && {
  id: t.id, code: t.code, name: bi(t.name_ar, t.name_en), category: t.category,
  unit: bi(t.unit_ar, t.unit_en), basePrice: t.base_price, turnaround: t.turnaround,
  desc: bi(t.desc_ar, t.desc_en)
};

function testsFor(d, ids) {
  const list = String(ids || "").split(",").filter(Boolean);
  if (!list.length) return [];
  return d.tests.filter((t) => list.includes(t.id)).map(testShape);
}

const requestShape = (d, r, withClient = true) => r && {
  id: r.id,
  clientId: r.client_id,
  client: withClient ? clientCard(d, r.client_id) : undefined,
  title: bi(r.title_ar, r.title_en),
  sample: bi(r.sample_ar, r.sample_en),
  desc: bi(r.desc_ar, r.desc_en),
  tests: testsFor(d, r.test_ids),
  testIds: String(r.test_ids || "").split(",").filter(Boolean),
  quantity: r.quantity,
  unit: bi(r.unit_ar, r.unit_en),
  deadline: r.deadline,
  budgetMin: r.budget_min,
  budgetMax: r.budget_max,
  city: bi(r.city_ar, r.city_en),
  status: r.status,
  createdAt: r.created_at,
  bidsCount: d.bids.filter((b) => b.request_id === r.id).length
};

function clientCard(d, id) {
  const u = byId(d.users, id);
  if (!u) return null;
  return { id: u.id, name: bi(u.name_ar, u.name_en), org: bi(u.org_ar, u.org_en), city: bi(u.city_ar, u.city_en), logo: u.logo };
}

function labCard(d, id) {
  const u = byId(d.users, id);
  if (!u) return null;
  return {
    id: u.id, name: bi(u.name_ar, u.name_en), city: bi(u.city_ar, u.city_en),
    rating: u.rating, reviews: u.reviews, verified: !!u.verified, logo: u.logo,
    org: bi(u.org_ar, u.org_en), specialties: u.specialties ? String(u.specialties).split(",").filter(Boolean) : []
  };
}

const bidShape = (d, b) => b && {
  id: b.id, requestId: b.request_id, labId: b.lab_id, lab: labCard(d, b.lab_id),
  amount: b.amount, days: b.days, message: bi(b.msg_ar, b.msg_en),
  milestones: J(b.milestones, []), status: b.status, createdAt: b.created_at,
  request: byId(d.requests, b.request_id) ? requestShape(d, byId(d.requests, b.request_id), false) : null
};

const milestoneShape = (m) => m && {
  id: m.id, jobId: m.job_id, title: bi(m.title_ar, m.title_en), amount: m.amount,
  dueAt: m.due_at, status: m.status, hours: m.hours, scope: bi(m.scope_ar, m.scope_en), position: m.position
};

const logShape = (l) => l && {
  id: l.id, jobId: l.job_id, date: l.date, task: bi(l.task_ar, l.task_en),
  hours: l.hours, billable: !!l.billable, status: l.status, note: l.note, approvedAt: l.approved_at
};

const reportShape = (r) => r && {
  id: r.id, jobId: r.job_id, title: bi(r.title_ar, r.title_en), version: r.version,
  issuedAt: r.issued_at, status: r.status, summary: bi(r.summary_ar, r.summary_en),
  files: J(r.files, []), results: J(r.results, [])
};

function invoiceShape(d, i) {
  if (!i) return null;
  const s = settingsOf(d);
  const items = J(i.items, []);
  const subtotal = items.reduce((n, it) => n + Number(it.amount || 0), 0);
  const tax = Math.round((subtotal * Number(s.vat || 14)) / 100);
  return {
    id: i.id, jobId: i.job_id, number: i.number, issuedAt: i.issued_at, dueAt: i.due_at,
    status: i.status, items, subtotal, tax, total: subtotal + tax, paidAt: i.paid_at,
    vatRate: Number(s.vat || 14)
  };
}

const ticketShape = (d, t, withMessages = false) => t && {
  id: t.id, subject: bi(t.subject_ar, t.subject_en), category: t.category, priority: t.priority,
  status: t.status, requester: clientCard(d, t.requester_id), assignee: bi(t.assignee_ar, t.assignee_en),
  jobId: t.job_id, createdAt: t.created_at, updatedAt: t.updated_at,
  messages: withMessages
    ? d.ticket_messages.filter((m) => m.ticket_id === t.id)
        .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
        .map((m) => ({
          id: m.id, author: m.author, authorCard: clientCard(d, m.author), body: bi(m.body, m.body_en), createdAt: m.created_at
        }))
    : undefined
};

function jobShape(d, j, deep = false) {
  if (!j) return null;
  const ms = d.milestones.filter((m) => m.job_id === j.id).sort((a, b) => (a.position || 0) - (b.position || 0)).map(milestoneShape);
  const rep = d.reports.filter((r) => r.job_id === j.id).sort((a, b) => (b.version || 0) - (a.version || 0))[0];
  const inv = d.invoices.filter((i) => i.job_id === j.id).sort((a, b) => String(b.issued_at).localeCompare(String(a.issued_at)))[0];
  const out = {
    id: j.id, requestId: j.request_id, clientId: j.client_id, labId: j.lab_id,
    client: clientCard(d, j.client_id), lab: labCard(d, j.lab_id),
    title: bi(j.title_ar, j.title_en), status: j.status, value: j.value,
    startedAt: j.started_at, dueAt: j.due_at, progress: j.progress,
    milestones: ms,
    report: reportShape(rep),
    invoice: invoiceShape(d, inv)
  };
  if (deep) {
    out.logs = d.work_logs.filter((l) => l.job_id === j.id)
      .sort((a, b) => String(b.date).localeCompare(String(a.date))).map(logShape);
    out.activity = d.activity.filter((a) => a.job_id === j.id)
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
      .map((a) => ({ id: a.id, kind: a.kind, text: bi(a.text_ar, a.text_en), createdAt: a.created_at }));
    out.tests = j.request_id
      ? testsFor(d, (byId(d.requests, j.request_id) || {}).test_ids)
      : [];
  }
  return out;
}

/** The 7-day rule: pending hours older than N days approve themselves. */
export async function runAutoApproval() {
  const { s, d } = await snap();
  const settings = settingsOf(d);
  const days = Number(settings.autoApproveDays || 7);
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  const due = d.work_logs.filter((l) => l.status === "pending" && String(l.date || "") <= cutoff);
  for (const l of due) {
    await s.work_logs.update(l.id, { status: "approved", approved_at: nowISO() });
    await s.activity.insert({
      id: newId("act"), job_id: l.job_id, request_id: null, kind: "log",
      text_ar: "اعتماد تلقائي لساعات بعد 7 أيام", text_en: "Hours auto-approved after 7 days", created_at: nowISO()
    });
  }
  return due.length;
}

async function addActivity(s, { jobId = null, requestId = null, kind, ar, en }) {
  await s.activity.insert({
    id: newId("act"), job_id: jobId, request_id: requestId, kind,
    text_ar: ar, text_en: en, created_at: nowISO()
  });
}

async function recomputeProgress(s, d, jobId) {
  const ms = d.milestones.filter((m) => m.job_id === jobId);
  const done = ms.filter((m) => m.status === "paid" || m.status === "approved").length;
  const pct = ms.length ? Math.round((done / ms.length) * 100) : 0;
  await s.jobs.update(jobId, { progress: pct });
  return pct;
}

/* ============================================================ */
export const handlers = {
  /* ---------- session: Odoo res.users ---------- */
  me(ctx) {
    // The footer shows where the data actually lives, so the UI never claims
    // a backend the server is not using.
    return { user: userShape(ctx.user), backend: storeKind() };
  },

  async signIn(ctx, { email, password }) {
    const { s, d } = await snap();
    const u = d.users.find((x) => String(x.email || "").toLowerCase() === String(email || "").trim().toLowerCase());
    if (!u) throw new Error("no-account");
    if (!checkPassword(password, u.pass_hash)) throw new Error("bad-password");
    if (u.status !== "active") throw new Error("suspended");
    const token = createSession(u.id);
    return { token, user: userShape(u) };
  },

  async signUp(ctx, { name, email, password, role, org }) {
    const { s, d } = await snap();
    const clean = String(email || "").trim().toLowerCase();
    if (!clean.includes("@")) throw new Error("bad-email");
    if (String(password || "").length < 6) throw new Error("short-password");
    if (d.users.some((u) => String(u.email || "").toLowerCase() === clean)) throw new Error("email-taken");
    const id = newId("usr");
    const r = role === "lab" ? "lab" : "client";
    const row = {
      id, name_ar: name, name_en: name, email: clean, pass_hash: hashPassword(password), role: r,
      org_ar: org || "", org_en: org || "", city_ar: "القاهرة", city_en: "Cairo", phone: "",
      status: "active", joined: nowISO().slice(0, 10), rating: 0, reviews: 0,
      about_ar: "", about_en: "", specialties: "", verified: 0, logo: String(name || "?").slice(0, 2).toUpperCase()
    };
    await s.users.insert(row);
    const token = createSession(id);
    return { token, user: userShape(row) };
  },

  signOut(ctx) {
    const token = parseCookies(ctx.req.headers.cookie || "").mamal_sid;
    destroySession(token);
    return { ok: true };
  },

  /* ---------- catalogue: Odoo product.template / res.partner ---------- */
  async listTests() {
    const { d } = await snap();
    return d.tests.slice().sort((a, b) => String(a.code).localeCompare(String(b.code))).map(testShape);
  },

  async listLabs() {
    const { d } = await snap();
    return d.users
      .filter((u) => u.role === "lab" && u.status === "active")
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))
      .map((u) => {
        const card = labCard(d, u.id);
        const jobs = d.jobs.filter((j) => j.lab_id === u.id).length;
        return { ...card, completed: jobs, about: bi(u.about_ar, u.about_en), joined: u.joined };
      });
  },

  /* ---------- client: Odoo project.project ---------- */
  async clientDashboard(ctx) {
    await runAutoApproval();
    const { d } = await snap();
    const uid = ctx.user.id;
    const requests = d.requests.filter((r) => r.client_id === uid)
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
      .map((r) => requestShape(d, r, false));
    const jobs = d.jobs.filter((j) => j.client_id === uid)
      .sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)))
      .map((j) => jobShape(d, j));
    const myRequestIds = d.requests.filter((r) => r.client_id === uid).map((r) => r.id);
    const bids = d.bids.filter((b) => b.status === "sent" && myRequestIds.includes(b.request_id)).length;
    const myJobIds = d.jobs.filter((j) => j.client_id === uid).map((j) => j.id);
    const due = d.invoices.filter((i) => myJobIds.includes(i.job_id)).map((i) => invoiceShape(d, i))
      .filter((i) => i.status !== "paid").reduce((n, i) => n + i.total, 0);
    const reports = d.reports.filter((rp) => myJobIds.includes(rp.job_id) && rp.status !== "draft").length;
    const pendingMs = d.milestones.filter((m) => myJobIds.includes(m.job_id) && m.status === "in_review").map(milestoneShape);
    return {
      stats: { openRequests: requests.filter((r) => r.status === "open").length, bids, activeJobs: jobs.filter((j) => j.status !== "closed").length, due, reports },
      jobs: jobs.slice(0, 4),
      requests: requests.slice(0, 4),
      milestones: pendingMs,
      activity: d.activity.filter((a) => a.job_id && myJobIds.includes(a.job_id))
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 6)
        .map((a) => ({ id: a.id, kind: a.kind, text: bi(a.text_ar, a.text_en), createdAt: a.created_at }))
    };
  },

  async createRequest(ctx, payload) {
    const { s } = await snap();
    const id = newId("req");
    const uid = ctx.user.id;
    await s.requests.insert({
      id, client_id: uid, title_ar: payload.title, title_en: payload.title,
      sample_ar: payload.sample || "", sample_en: payload.sample || "",
      desc_ar: payload.desc || "", desc_en: payload.desc || "",
      test_ids: (payload.testIds || []).join(","), quantity: Number(payload.quantity || 1),
      unit_ar: payload.unit || "عينة", unit_en: payload.unit || "sample",
      deadline: payload.deadline || null, budget_min: Number(payload.budgetMin || 0),
      budget_max: Number(payload.budgetMax || 0), city_ar: payload.city || "القاهرة",
      city_en: payload.city || "Cairo", status: "open", created_at: nowISO()
    });
    await addActivity(s, { requestId: id, kind: "request", ar: "تم نشر طلب تحليل جديد", en: "New analysis request posted" });
    const { d } = await snap();
    return { request: requestShape(d, byId(d.requests, id)) };
  },

  async listMyRequests(ctx) {
    const { d } = await snap();
    return d.requests.filter((r) => r.client_id === ctx.user.id)
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
      .map((r) => requestShape(d, r, false));
  },

  async getRequest(ctx, { id }) {
    const { d } = await snap();
    const r = byId(d.requests, id);
    if (!r) throw new Error("not-found");
    const bids = d.bids.filter((b) => b.request_id === id).sort((a, b) => Number(a.amount) - Number(b.amount)).map((b) => bidShape(d, b));
    return { request: requestShape(d, r), bids };
  },

  /* ---------- bids: Odoo project.task on the request project ---------- */
  async acceptBid(ctx, { bidId }) {
    const { s, d } = await snap();
    const b = byId(d.bids, bidId);
    if (!b) throw new Error("not-found");
    const r = byId(d.requests, b.request_id);
    if (r.status === "awarded") throw new Error("already-awarded");
    const jobId = newId("job");
    const due = new Date(Date.now() + Number(b.days || 7) * 86400000).toISOString().slice(0, 10);
    const ms = J(b.milestones, []);
    for (const other of d.bids.filter((x) => x.request_id === r.id)) {
      await s.bids.update(other.id, { status: "lost" });
    }
    await s.bids.update(b.id, { status: "won" });
    await s.requests.update(r.id, { status: "awarded" });
    await s.jobs.insert({
      id: jobId, request_id: r.id, client_id: r.client_id, lab_id: b.lab_id,
      title_ar: r.title_ar, title_en: r.title_en, status: "active", value: b.amount,
      started_at: nowISO().slice(0, 10), due_at: due, progress: 0, created_at: nowISO()
    });
    const parts = ms.length ? ms : [{ ar: "التنفيذ", en: "Delivery", amount: b.amount }];
    for (let i = 0; i < parts.length; i++) {
      const m = parts[i];
      await s.milestones.insert({
        id: newId("ms"), job_id: jobId,
        title_ar: m.ar || m.title || "مرحلة", title_en: m.en || m.title || "Milestone",
        amount: Number(m.amount || Math.round(b.amount / parts.length)),
        due_at: new Date(Date.now() + ((i + 1) * Number(b.days || 7) * 86400000) / parts.length).toISOString().slice(0, 10),
        status: i === 0 ? "in_review" : "pending", hours: 0,
        scope_ar: m.ar || "", scope_en: m.en || "", position: i + 1
      });
    }
    await addActivity(s, { jobId, requestId: r.id, kind: "bid", ar: "تم قبول عرض المعمل وبدأ التنفيذ", en: "Lab bid accepted, work started" });
    const fresh = await snap();
    return { job: jobShape(fresh.d, byId(fresh.d.jobs, jobId), true) };
  },

  /* ---------- jobs, milestones, invoices ---------- */
  async listJobs(ctx) {
    await runAutoApproval();
    const { d } = await snap();
    const role = ctx.user.role;
    const rows = d.jobs.filter((j) => (role === "lab" ? j.lab_id === ctx.user.id : role === "admin" ? true : j.client_id === ctx.user.id))
      .sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)));
    return rows.map((j) => jobShape(d, j));
  },

  async getJob(ctx, { id }) {
    await runAutoApproval();
    const { d } = await snap();
    const j = byId(d.jobs, id);
    if (!j) throw new Error("not-found");
    return { job: jobShape(d, j, true) };
  },

  async approveMilestone(ctx, { milestoneId }) {
    const { s, d } = await snap();
    const m = byId(d.milestones, milestoneId);
    if (!m) throw new Error("not-found");
    await s.milestones.update(milestoneId, { status: "approved" });
    await recomputeProgress(s, d, m.job_id);
    await addActivity(s, { jobId: m.job_id, kind: "milestone", ar: "تمت الموافقة على المرحلة: " + m.title_ar, en: "Milestone approved: " + m.title_en });
    const fresh = await snap();
    return { job: jobShape(fresh.d, byId(fresh.d.jobs, m.job_id), true) };
  },

  async releaseMilestone(ctx, { milestoneId }) {
    const { s, d } = await snap();
    const m = byId(d.milestones, milestoneId);
    if (!m) throw new Error("not-found");
    if (m.status !== "approved") throw new Error("not-approved");
    const job = byId(d.jobs, m.job_id);
    await s.milestones.update(milestoneId, { status: "paid" });
    const existing = d.invoices.filter((i) => i.job_id === m.job_id && i.status !== "paid")
      .sort((a, b) => String(b.issued_at).localeCompare(String(a.issued_at)))[0];
    const line = { label: { ar: m.title_ar, en: m.title_en }, amount: m.amount, milestoneId: m.id };
    if (existing) {
      const items = J(existing.items, []).concat([line]);
      await s.invoices.update(existing.id, { items: JSON.stringify(items) });
    } else {
      const num = "INV-2026-" + String(d.invoices.length + 120).padStart(4, "0");
      await s.invoices.insert({
        id: newId("inv"), job_id: m.job_id, number: num, issued_at: nowISO().slice(0, 10),
        due_at: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        status: "due", items: JSON.stringify([line]), paid_at: null
      });
    }
    const rest = d.milestones.filter((x) => x.job_id === m.job_id && x.id !== m.id);
    if (rest.every((x) => x.status === "paid")) await s.jobs.update(m.job_id, { status: "closed", progress: 100 });
    await addActivity(s, { jobId: m.job_id, kind: "payment", ar: "تم صرف مبلغ المرحلة: " + m.title_ar, en: "Milestone payment released: " + m.title_en });
    const fresh = await snap();
    await recomputeProgress(s, fresh.d, m.job_id);
    const after = await snap();
    return { job: jobShape(after.d, byId(after.d.jobs, m.job_id), true), jobId: job.id };
  },

  async requestRevision(ctx, { milestoneId, note }) {
    const { s, d } = await snap();
    const m = byId(d.milestones, milestoneId);
    if (!m) throw new Error("not-found");
    await s.milestones.update(milestoneId, { status: "pending" });
    await addActivity(s, { jobId: m.job_id, kind: "revision", ar: "طلب تعديل على المرحلة: " + (note || ""), en: "Revision requested: " + (note || "") });
    const fresh = await snap();
    return { job: jobShape(fresh.d, byId(fresh.d.jobs, m.job_id), true) };
  },

  async approveHours(ctx, { ids }) {
    const { s, d } = await snap();
    const list = (ids || []).filter(Boolean);
    if (!list.length) return { approved: 0 };
    for (const id of list) {
      const l = byId(d.work_logs, id);
      if (!l) continue;
      await s.work_logs.update(id, { status: "approved", approved_at: nowISO() });
      await addActivity(s, { jobId: l.job_id, kind: "log", ar: "العميل اعتمد ساعات مسجلة", en: "Client approved logged hours" });
    }
    return { approved: list.length };
  },

  async disputeHours(ctx, { id, note }) {
    const { s, d } = await snap();
    const l = byId(d.work_logs, id);
    if (!l) throw new Error("not-found");
    await s.work_logs.update(id, { status: "disputed", note: note || "" });
    await addActivity(s, { jobId: l.job_id, kind: "log", ar: "العميل اعترض على ساعات: " + (note || ""), en: "Client disputed hours: " + (note || "") });
    return { ok: true };
  },

  async logTime(ctx, payload) {
    const { s } = await snap();
    const row = await s.work_logs.insert({
      id: newId("log"), job_id: payload.jobId, date: payload.date || nowISO().slice(0, 10),
      task_ar: payload.task || "", task_en: payload.task || "",
      hours: Number(payload.hours || 0), billable: payload.billable === false ? 0 : 1,
      status: "pending", approved_at: null
    });
    return { log: logShape(row) };
  },

  async listInvoices(ctx) {
    const { d } = await snap();
    const role = ctx.user.role;
    const jobIds = d.jobs.filter((j) => (role === "lab" ? j.lab_id === ctx.user.id : role === "admin" ? true : j.client_id === ctx.user.id)).map((j) => j.id);
    return d.invoices.filter((i) => jobIds.includes(i.job_id))
      .sort((a, b) => String(b.issued_at).localeCompare(String(a.issued_at)))
      .map((i) => invoiceShape(d, i));
  },

  async getInvoice(ctx, { id }) {
    const { d } = await snap();
    const inv = invoiceShape(d, byId(d.invoices, id));
    if (!inv) throw new Error("not-found");
    return { invoice: inv, job: jobShape(d, byId(d.jobs, inv.jobId)) };
  },

  async payInvoice(ctx, { id }) {
    const { s, d } = await snap();
    const inv = byId(d.invoices, id);
    if (!inv) throw new Error("not-found");
    await s.invoices.update(id, { status: "paid", paid_at: nowISO() });
    await addActivity(s, { jobId: inv.job_id, kind: "invoice", ar: "تم دفع الفاتورة " + inv.number, en: "Invoice paid: " + inv.number });
    const fresh = await snap();
    return { invoice: invoiceShape(fresh.d, byId(fresh.d.invoices, id)) };
  },

  /* ---------- reports ---------- */
  async listReports(ctx) {
    const { d } = await snap();
    const role = ctx.user.role;
    const jobIds = d.jobs.filter((j) => (role === "lab" ? j.lab_id === ctx.user.id : role === "admin" ? true : j.client_id === ctx.user.id)).map((j) => j.id);
    return d.reports.filter((r) => jobIds.includes(r.job_id))
      .sort((a, b) => String(b.issued_at).localeCompare(String(a.issued_at)))
      .map((r) => ({ ...reportShape(r), job: jobShape(d, byId(d.jobs, r.job_id)) }));
  },

  async getReport(ctx, { id }) {
    const { d } = await snap();
    const r = byId(d.reports, id);
    if (!r) throw new Error("not-found");
    return { report: reportShape(r), job: jobShape(d, byId(d.jobs, r.job_id)) };
  },

  async submitReport(ctx, { jobId, title, summary, results, files, status }) {
    const { s, d } = await snap();
    const existing = d.reports.filter((r) => r.job_id === jobId).sort((a, b) => (b.version || 0) - (a.version || 0))[0];
    const version = existing ? Number(existing.version) + 1 : 1;
    const id = existing && existing.status === "draft" ? existing.id : newId("rep");
    const row = {
      job_id: jobId, title_ar: title, title_en: title, version,
      issued_at: nowISO().slice(0, 10), status: status || "delivered",
      summary_ar: summary || "", summary_en: summary || "",
      files: JSON.stringify(files || []), results: JSON.stringify(results || [])
    };
    if (existing && existing.status === "draft") await s.reports.update(id, row);
    else await s.reports.insert({ id, ...row });
    await s.jobs.update(jobId, { status: "delivered", progress: 100 });
    await addActivity(s, { jobId, kind: "report", ar: "تم تسليم التقرير للعميل", en: "Report delivered to the client" });
    const fresh = await snap();
    return { report: reportShape(byId(fresh.d.reports, id)) };
  },

  /* ---------- lab side ---------- */
  async labDashboard(ctx) {
    await runAutoApproval();
    const { d } = await snap();
    const uid = ctx.user.id;
    const bids = d.bids.filter((b) => b.lab_id === uid).map((b) => bidShape(d, b));
    const jobs = d.jobs.filter((j) => j.lab_id === uid)
      .sort((a, b) => String(b.started_at).localeCompare(String(a.started_at))).map((j) => jobShape(d, j));
    const open = d.requests.filter((r) => r.status === "open")
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).map((r) => requestShape(d, r));
    const myJobIds = d.jobs.filter((j) => j.lab_id === uid).map((j) => j.id);
    const inv = d.invoices.filter((i) => myJobIds.includes(i.job_id)).map((i) => invoiceShape(d, i));
    const earned = inv.filter((i) => i.status === "paid").reduce((n, i) => n + i.total, 0);
    const pending = inv.filter((i) => i.status !== "paid").reduce((n, i) => n + i.total, 0);
    const awaiting = d.milestones.filter((m) => myJobIds.includes(m.job_id) && m.status === "in_review").map(milestoneShape);
    return {
      stats: { open: open.length, bids: bids.filter((b) => b.status === "sent").length, active: jobs.filter((j) => j.status === "active").length, earned, pending },
      bids: bids.slice(0, 4),
      jobs: jobs.slice(0, 4),
      requests: open.slice(0, 3),
      awaiting
    };
  },

  async listOpenRequests(ctx) {
    const { d } = await snap();
    const uid = ctx.user.id;
    return d.requests.filter((r) => r.status === "open")
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
      .map((r) => {
        const mine = d.bids.find((b) => b.request_id === r.id && b.lab_id === uid);
        return { ...requestShape(d, r), myBid: mine ? { id: mine.id, status: mine.status, amount: mine.amount } : null };
      });
  },

  async listMyBids(ctx) {
    const { d } = await snap();
    return d.bids.filter((b) => b.lab_id === ctx.user.id)
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).map((b) => bidShape(d, b));
  },

  async placeBid(ctx, payload) {
    const { s, d } = await snap();
    const r = byId(d.requests, payload.requestId);
    if (!r) throw new Error("not-found");
    if (r.status !== "open") throw new Error("closed");
    if (d.bids.some((b) => b.request_id === r.id && b.lab_id === ctx.user.id)) throw new Error("already-bid");
    const id = newId("bid");
    await s.bids.insert({
      id, request_id: r.id, lab_id: ctx.user.id, amount: Number(payload.amount || 0), days: Number(payload.days || 0),
      msg_ar: payload.message || "", msg_en: payload.message || "",
      milestones: JSON.stringify(payload.milestones && payload.milestones.length
        ? payload.milestones
        : [{ ar: "التنفيذ", en: "Delivery", amount: Number(payload.amount || 0) }]),
      status: "sent", created_at: nowISO()
    });
    await addActivity(s, { requestId: r.id, kind: "bid", ar: "وصل عرض جديد على الطلب", en: "A new bid arrived on the request" });
    const fresh = await snap();
    return { bid: bidShape(fresh.d, byId(fresh.d.bids, id)) };
  },

  async getEarnings(ctx) {
    const { d } = await snap();
    const uid = ctx.user.id;
    const myJobs = d.jobs.filter((j) => j.lab_id === uid);
    const invoices = d.invoices.filter((i) => myJobs.some((j) => j.id === i.job_id))
      .sort((a, b) => String(b.issued_at).localeCompare(String(a.issued_at)))
      .map((row) => {
        const inv = invoiceShape(d, row);
        const job = byId(d.jobs, row.job_id);
        inv.job = job ? { id: job.id, title: bi(job.title_ar, job.title_en) } : null;
        return inv;
      });
    const byMonth = {};
    for (const i of invoices) {
      const m = (i.issuedAt || "").slice(0, 7);
      if (!m) continue;
      byMonth[m] = (byMonth[m] || 0) + (i.status === "paid" ? i.total : 0);
    }
    const months = Object.keys(byMonth).sort().slice(-6).map((m) => ({ month: m, total: byMonth[m] }));
    const s = settingsOf(d);
    const paid = invoices.filter((i) => i.status === "paid").reduce((n, i) => n + i.total, 0);
    const due = invoices.filter((i) => i.status !== "paid").reduce((n, i) => n + i.total, 0);
    const commission = Math.round((paid * Number(s.commission || 12)) / 100);
    return {
      months,
      invoices,
      paid,
      due,
      commission,
      net: paid - commission,
      payoutCycle: s.payoutCycle,
      payouts: invoices.filter((i) => i.status === "paid").slice(0, 4).map((i) => ({
        id: i.id, amount: i.total, at: i.paidAt || i.issuedAt, job: jobShape(d, byId(d.jobs, i.jobId))
      }))
    };
  },

  /* ---------- support: Odoo helpdesk.ticket ---------- */
  async listTickets(ctx) {
    const { d } = await snap();
    const rows = ctx.user.role === "admin" ? d.tickets : d.tickets.filter((t) => t.requester_id === ctx.user.id);
    return rows.slice().sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).map((t) => ticketShape(d, t));
  },

  async getTicket(ctx, { id }) {
    const { d } = await snap();
    const t = byId(d.tickets, id);
    if (!t) throw new Error("not-found");
    return { ticket: ticketShape(d, t, true) };
  },

  async createTicket(ctx, { subject, category, priority, jobId, message }) {
    const { s } = await snap();
    const id = newId("tk");
    await s.tickets.insert({
      id, subject_ar: subject, subject_en: subject, category: category || "general",
      priority: priority || "normal", status: "open", requester_id: ctx.user.id,
      assignee_ar: "دعم معمل", assignee_en: "Mamal support", job_id: jobId || null,
      created_at: nowISO(), updated_at: nowISO()
    });
    if (message) {
      await s.ticket_messages.insert({ id: newId("tmsg"), ticket_id: id, author: ctx.user.id, body: message, body_en: message, created_at: nowISO() });
    }
    const fresh = await snap();
    return { ticket: ticketShape(fresh.d, byId(fresh.d.tickets, id), true) };
  },

  async replyTicket(ctx, { id, body }) {
    const { s, d } = await snap();
    const t = byId(d.tickets, id);
    if (!t) throw new Error("not-found");
    await s.ticket_messages.insert({ id: newId("tmsg"), ticket_id: id, author: ctx.user.id, body, body_en: body, created_at: nowISO() });
    await s.tickets.update(id, { updated_at: nowISO(), status: t.status === "closed" ? "open" : t.status });
    const fresh = await snap();
    return { ticket: ticketShape(fresh.d, byId(fresh.d.tickets, id), true) };
  },

  async closeTicket(ctx, { id }) {
    const { s } = await snap();
    await s.tickets.update(id, { status: "closed", updated_at: nowISO() });
    const fresh = await snap();
    return { ticket: ticketShape(fresh.d, byId(fresh.d.tickets, id), true) };
  },

  /* ---------- profile ---------- */
  getProfile(ctx) {
    return { user: userShape(ctx.user) };
  },

  async saveProfile(ctx, payload) {
    const { s } = await snap();
    await s.users.update(ctx.user.id, {
      name_ar: payload.name || ctx.user.name_ar, name_en: payload.name || ctx.user.name_en,
      phone: payload.phone || ctx.user.phone,
      org_ar: payload.org || ctx.user.org_ar, org_en: payload.org || ctx.user.org_en,
      city_ar: payload.city || ctx.user.city_ar, city_en: payload.city || ctx.user.city_en,
      about_ar: payload.about || ctx.user.about_ar, about_en: payload.about || ctx.user.about_en
    });
    const fresh = await snap();
    return { user: userShape(byId(fresh.d.users, ctx.user.id)) };
  },

  /* ---------- admin ---------- */
  async adminOverview() {
    await runAutoApproval();
    const { d } = await snap();
    const s = settingsOf(d);
    const paid = d.invoices.map((i) => invoiceShape(d, i)).filter((i) => i.status === "paid");
    return {
      stats: {
        users: d.users.length,
        labs: d.users.filter((u) => u.role === "lab").length,
        requests: d.requests.length,
        openRequests: d.requests.filter((r) => r.status === "open").length,
        jobs: d.jobs.length,
        gmv: d.jobs.reduce((n, j) => n + Number(j.value || 0), 0),
        revenue: Math.round(paid.reduce((n, i) => n + i.total, 0) * (Number(s.commission || 12) / 100)),
        tickets: d.tickets.filter((t) => t.status !== "closed").length,
        bids: d.bids.length
      },
      recentRequests: d.requests.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 5).map((r) => requestShape(d, r)),
      recentTickets: d.tickets.slice().sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).slice(0, 4).map((t) => ticketShape(d, t)),
      settings: s
    };
  },

  async adminUsers() {
    const { d } = await snap();
    return d.users.slice()
      .sort((a, b) => String(a.role).localeCompare(String(b.role)) || String(a.joined).localeCompare(String(b.joined)))
      .map((u) => ({ ...userShape(u), jobs: d.jobs.filter((j) => j.lab_id === u.id || j.client_id === u.id).length }));
  },

  async adminRequests() {
    const { d } = await snap();
    return d.requests.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).map((r) => requestShape(d, r));
  },

  async adminTickets() {
    const { d } = await snap();
    return d.tickets.slice().sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).map((t) => ticketShape(d, t));
  },

  async adminSettings() {
    const { d } = await snap();
    return settingsOf(d);
  },

  async adminSetUserStatus(ctx, { id, status }) {
    const { s } = await snap();
    await s.users.update(id, { status });
    const fresh = await snap();
    return { user: userShape(byId(fresh.d.users, id)) };
  },

  async adminReassignJob(ctx, { jobId, labId }) {
    const { s } = await snap();
    await s.jobs.update(jobId, { lab_id: labId });
    await addActivity(s, { jobId, kind: "assign", ar: "تم تحويل المشروع لمعمل آخر", en: "Job reassigned to another lab" });
    const fresh = await snap();
    return { job: jobShape(fresh.d, byId(fresh.d.jobs, jobId)) };
  },

  async adminCloseTicket(ctx, { id }) {
    const { s } = await snap();
    await s.tickets.update(id, { status: "closed", updated_at: nowISO() });
    const fresh = await snap();
    return { ticket: ticketShape(fresh.d, byId(fresh.d.tickets, id), true) };
  },

  async adminSaveSettings(ctx, payload) {
    const { s } = await snap();
    for (const [k, v] of Object.entries(payload || {})) await s.settings.set(k, JSON.stringify(v));
    const fresh = await snap();
    return { settings: settingsOf(fresh.d) };
  }
};

export const handlerNames = Object.keys(handlers);
