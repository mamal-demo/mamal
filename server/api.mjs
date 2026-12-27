/* ============================================================
   معمل API — every screen action lives here.
   Each handler maps to an Odoo model in the comment above it, so
   switching to Odoo means replacing the body, not the contract.
   ============================================================ */
import { all, one, run, newId, nowISO, tx } from "./db.mjs";
import { hashPassword, checkPassword, createSession, destroySession, currentUser, parseCookies } from "./auth.mjs";

const J = (v, fallback = null) => {
  try { return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};
const bi = (ar, en) => ({ ar: ar || "", en: en || en || ar || "" });

function settings() {
  const rows = all("SELECT key, value FROM settings");
  const out = {};
  for (const r of rows) out[r.key] = J(r.value, r.value);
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

function testsFor(ids) {
  const list = String(ids || "").split(",").filter(Boolean);
  if (!list.length) return [];
  return all(`SELECT * FROM tests WHERE id IN (${list.map(() => "?").join(",")})`, ...list).map(testShape);
}

const requestShape = (r, withClient = true) => r && {
  id: r.id,
  clientId: r.client_id,
  client: withClient ? clientCard(r.client_id) : undefined,
  title: bi(r.title_ar, r.title_en),
  sample: bi(r.sample_ar, r.sample_en),
  desc: bi(r.desc_ar, r.desc_en),
  tests: testsFor(r.test_ids),
  testIds: String(r.test_ids || "").split(",").filter(Boolean),
  quantity: r.quantity,
  unit: bi(r.unit_ar, r.unit_en),
  deadline: r.deadline,
  budgetMin: r.budget_min,
  budgetMax: r.budget_max,
  city: bi(r.city_ar, r.city_en),
  status: r.status,
  createdAt: r.created_at,
  bidsCount: one("SELECT COUNT(*) AS n FROM bids WHERE request_id = ?", r.id).n
};

function clientCard(id) {
  const u = one("SELECT * FROM users WHERE id = ?", id);
  if (!u) return null;
  return { id: u.id, name: bi(u.name_ar, u.name_en), org: bi(u.org_ar, u.org_en), city: bi(u.city_ar, u.city_en), logo: u.logo };
}

function labCard(id) {
  const u = one("SELECT * FROM users WHERE id = ?", id);
  if (!u) return null;
  return {
    id: u.id, name: bi(u.name_ar, u.name_en), city: bi(u.city_ar, u.city_en),
    rating: u.rating, reviews: u.reviews, verified: !!u.verified, logo: u.logo,
    org: bi(u.org_ar, u.org_en), specialties: u.specialties ? String(u.specialties).split(",").filter(Boolean) : []
  };
}

const bidShape = (b) => b && {
  id: b.id, requestId: b.request_id, labId: b.lab_id, lab: labCard(b.lab_id),
  amount: b.amount, days: b.days, message: bi(b.msg_ar, b.msg_en),
  milestones: J(b.milestones, []), status: b.status, createdAt: b.created_at,
  request: one("SELECT * FROM requests WHERE id = ?", b.request_id)
    ? requestShape(one("SELECT * FROM requests WHERE id = ?", b.request_id), false) : null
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

function invoiceShape(i) {
  if (!i) return null;
  const s = settings();
  const items = J(i.items, []);
  const subtotal = items.reduce((n, it) => n + Number(it.amount || 0), 0);
  const tax = Math.round((subtotal * Number(s.vat || 14)) / 100);
  return {
    id: i.id, jobId: i.job_id, number: i.number, issuedAt: i.issued_at, dueAt: i.due_at,
    status: i.status, items, subtotal, tax, total: subtotal + tax, paidAt: i.paid_at,
    vatRate: Number(s.vat || 14)
  };
}

const ticketShape = (t, withMessages = false) => t && {
  id: t.id, subject: bi(t.subject_ar, t.subject_en), category: t.category, priority: t.priority,
  status: t.status, requester: clientCard(t.requester_id), assignee: bi(t.assignee_ar, t.assignee_en),
  jobId: t.job_id, createdAt: t.created_at, updatedAt: t.updated_at,
  messages: withMessages
    ? all("SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY created_at", t.id).map((m) => ({
        id: m.id, author: m.author, authorCard: clientCard(m.author), body: bi(m.body, m.body_en), createdAt: m.created_at
      }))
    : undefined
};

function jobShape(j, deep = false) {
  if (!j) return null;
  const ms = all("SELECT * FROM milestones WHERE job_id = ? ORDER BY position", j.id).map(milestoneShape);
  const rep = one("SELECT * FROM reports WHERE job_id = ? ORDER BY version DESC", j.id);
  const inv = one("SELECT * FROM invoices WHERE job_id = ? ORDER BY issued_at DESC", j.id);
  const out = {
    id: j.id, requestId: j.request_id, clientId: j.client_id, labId: j.lab_id,
    client: clientCard(j.client_id), lab: labCard(j.lab_id),
    title: bi(j.title_ar, j.title_en), status: j.status, value: j.value,
    startedAt: j.started_at, dueAt: j.due_at, progress: j.progress,
    milestones: ms,
    report: reportShape(rep),
    invoice: invoiceShape(inv)
  };
  if (deep) {
    out.logs = all("SELECT * FROM work_logs WHERE job_id = ? ORDER BY date DESC", j.id).map(logShape);
    out.activity = all("SELECT * FROM activity WHERE job_id = ? ORDER BY created_at DESC", j.id).map((a) => ({
      id: a.id, kind: a.kind, text: bi(a.text_ar, a.text_en), createdAt: a.created_at
    }));
    out.tests = j.request_id
      ? testsFor((one("SELECT test_ids FROM requests WHERE id = ?", j.request_id) || {}).test_ids)
      : [];
  }
  return out;
}

/** The 7-day rule: pending hours older than N days approve themselves. */
export function runAutoApproval() {
  const s = settings();
  const days = Number(s.autoApproveDays || 7);
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  const res = run(
    `UPDATE work_logs SET status = 'approved', approved_at = ?
     WHERE status = 'pending' AND date <= ?`,
    nowISO(), cutoff
  );
  if (res.changes) {
    for (const l of all("SELECT * FROM work_logs WHERE status='approved' AND approved_at >= ?", new Date(Date.now() - 5000).toISOString())) {
      addActivity(l.job_id, null, "log", "اعتماد تلقائي لساعات بعد 7 أيام", "Hours auto-approved after 7 days");
    }
  }
  return res.changes;
}

function addActivity(jobId, requestId, kind, ar, en) {
  run(
    "INSERT INTO activity (id, job_id, request_id, kind, text_ar, text_en, created_at) VALUES (?,?,?,?,?,?,?)",
    newId("act"), jobId, requestId, kind, ar, en, nowISO()
  );
}

const recomputeProgress = (jobId) => {
  const ms = all("SELECT status FROM milestones WHERE job_id = ?", jobId);
  const done = ms.filter((m) => m.status === "paid" || m.status === "approved").length;
  const pct = ms.length ? Math.round((done / ms.length) * 100) : 0;
  run("UPDATE jobs SET progress = ? WHERE id = ?", pct, jobId);
  return pct;
};

/* ============================================================ */
export const handlers = {
  /* ---------- session: Odoo res.users ---------- */
  me(ctx) {
    return { user: userShape(ctx.user) };
  },

  signIn(ctx, { email, password }) {
    const u = one("SELECT * FROM users WHERE lower(email) = lower(?)", String(email || "").trim());
    if (!u) throw new Error("no-account");
    if (!checkPassword(password, u.pass_hash)) throw new Error("bad-password");
    if (u.status !== "active") throw new Error("suspended");
    const token = createSession(u.id);
    return { token, user: userShape(u) };
  },

  signUp(ctx, { name, email, password, role, org }) {
    const clean = String(email || "").trim().toLowerCase();
    if (!clean.includes("@")) throw new Error("bad-email");
    if (String(password || "").length < 6) throw new Error("short-password");
    if (one("SELECT id FROM users WHERE lower(email) = lower(?)", clean)) throw new Error("email-taken");
    const id = newId("usr");
    const r = role === "lab" ? "lab" : "client";
    run(
      `INSERT INTO users (id,name_ar,name_en,email,pass_hash,role,org_ar,org_en,city_ar,city_en,phone,status,joined,rating,reviews,about_ar,about_en,specialties,verified,logo)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      id, name, name, clean, hashPassword(password), r, org || "", org || "", "القاهرة", "Cairo", "", "active",
      nowISO().slice(0, 10), 0, 0, "", "", "", r === "lab" ? 0 : 0, String(name || "?").slice(0, 2).toUpperCase()
    );
    const token = createSession(id);
    return { token, user: userShape(one("SELECT * FROM users WHERE id = ?", id)) };
  },

  signOut(ctx) {
    const token = parseCookies(ctx.req.headers.cookie || "").mamal_sid;
    destroySession(token);
    return { ok: true };
  },

  /* ---------- catalogue: Odoo product.template / res.partner ---------- */
  listTests() {
    return all("SELECT * FROM tests ORDER BY code").map(testShape);
  },

  listLabs() {
    return all("SELECT * FROM users WHERE role = 'lab' AND status = 'active' ORDER BY rating DESC").map((u) => {
      const card = labCard(u.id);
      const jobs = one("SELECT COUNT(*) AS n FROM jobs WHERE lab_id = ?", u.id).n;
      return { ...card, completed: jobs, about: bi(u.about_ar, u.about_en), joined: u.joined };
    });
  },

  /* ---------- client: Odoo crm.lead + project.project ---------- */
  clientDashboard(ctx) {
    runAutoApproval();
    const uid = ctx.user.id;
    const requests = all("SELECT * FROM requests WHERE client_id = ? ORDER BY created_at DESC", uid).map((r) => requestShape(r, false));
    const jobs = all("SELECT * FROM jobs WHERE client_id = ? ORDER BY started_at DESC", uid).map((j) => jobShape(j));
    const bids = one(
      `SELECT COUNT(*) AS n FROM bids b JOIN requests r ON r.id = b.request_id WHERE r.client_id = ? AND b.status = 'sent'`, uid
    ).n;
    const due = all("SELECT * FROM invoices WHERE job_id IN (SELECT id FROM jobs WHERE client_id = ?)", uid)
      .map(invoiceShape).filter((i) => i.status !== "paid").reduce((n, i) => n + i.total, 0);
    const reports = one(
      `SELECT COUNT(*) AS n FROM reports rp JOIN jobs j ON j.id = rp.job_id WHERE j.client_id = ? AND rp.status != 'draft'`, uid
    ).n;
    const pendingMs = all(
      `SELECT m.* FROM milestones m JOIN jobs j ON j.id = m.job_id WHERE j.client_id = ? AND m.status = 'in_review'`, uid
    ).map(milestoneShape);
    return {
      stats: { openRequests: requests.filter((r) => r.status === "open").length, bids, activeJobs: jobs.filter((j) => j.status !== "closed").length, due, reports },
      jobs: jobs.slice(0, 4),
      requests: requests.slice(0, 4),
      milestones: pendingMs,
      activity: all(
        `SELECT a.* FROM activity a JOIN jobs j ON j.id = a.job_id WHERE j.client_id = ? ORDER BY a.created_at DESC LIMIT 6`, uid
      ).map((a) => ({ id: a.id, kind: a.kind, text: bi(a.text_ar, a.text_en), createdAt: a.created_at }))
    };
  },

  createRequest(ctx, payload) {
    const id = newId("req");
    const uid = ctx.user.id;
    run(
      `INSERT INTO requests (id,client_id,title_ar,title_en,sample_ar,sample_en,desc_ar,desc_en,test_ids,quantity,unit_ar,unit_en,deadline,budget_min,budget_max,city_ar,city_en,status,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      id, uid, payload.title, payload.title, payload.sample || "", payload.sample || "", payload.desc || "", payload.desc || "",
      (payload.testIds || []).join(","), Number(payload.quantity || 1), payload.unit || "عينة", payload.unit || "sample",
      payload.deadline || null, Number(payload.budgetMin || 0), Number(payload.budgetMax || 0),
      payload.city || "القاهرة", payload.city || "Cairo", "open", nowISO()
    );
    addActivity(null, id, "request", "تم نشر طلب تحليل جديد", "New analysis request posted");
    return { request: requestShape(one("SELECT * FROM requests WHERE id = ?", id)) };
  },

  listMyRequests(ctx) {
    return all("SELECT * FROM requests WHERE client_id = ? ORDER BY created_at DESC", ctx.user.id).map((r) => requestShape(r, false));
  },

  getRequest(ctx, { id }) {
    const r = one("SELECT * FROM requests WHERE id = ?", id);
    if (!r) throw new Error("not-found");
    const bids = all("SELECT * FROM bids WHERE request_id = ? ORDER BY amount", id).map(bidShape);
    return { request: requestShape(r), bids };
  },

  /* ---------- bids: Odoo sale.order (the lab's quote) ---------- */
  acceptBid(ctx, { bidId }) {
    const b = one("SELECT * FROM bids WHERE id = ?", bidId);
    if (!b) throw new Error("not-found");
    const r = one("SELECT * FROM requests WHERE id = ?", b.request_id);
    if (r.status === "awarded") throw new Error("already-awarded");
    const jobId = newId("job");
    const due = new Date(Date.now() + Number(b.days || 7) * 86400000).toISOString().slice(0, 10);
    const ms = J(b.milestones, []);
    tx(() => {
      run("UPDATE bids SET status = 'lost' WHERE request_id = ?", r.id);
      run("UPDATE bids SET status = 'won' WHERE id = ?", b.id);
      run("UPDATE requests SET status = 'awarded' WHERE id = ?", r.id);
      run(
        `INSERT INTO jobs (id,request_id,client_id,lab_id,title_ar,title_en,status,value,started_at,due_at,progress,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        jobId, r.id, r.client_id, b.lab_id, r.title_ar, r.title_en, "active", b.amount,
        nowISO().slice(0, 10), due, 0, nowISO()
      );
      const parts = ms.length ? ms : [{ ar: "التنفيذ", en: "Delivery", amount: b.amount }];
      parts.forEach((m, i) => {
        run(
          `INSERT INTO milestones (id,job_id,title_ar,title_en,amount,due_at,status,hours,scope_ar,scope_en,position)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
          newId("ms"), jobId, m.ar || m.title || "مرحلة", m.en || m.title || "Milestone",
          Number(m.amount || Math.round(b.amount / parts.length)),
          new Date(Date.now() + ((i + 1) * Number(b.days || 7) * 86400000) / parts.length).toISOString().slice(0, 10),
          i === 0 ? "in_review" : "pending", 0, m.ar || "", m.en || "", i + 1
        );
      });
      addActivity(jobId, r.id, "bid", "تم قبول عرض المعمل وبدأ التنفيذ", "Lab bid accepted, work started");
    });
    return { job: jobShape(one("SELECT * FROM jobs WHERE id = ?", jobId), true) };
  },

  /* ---------- jobs, milestones, invoices ---------- */
  listJobs(ctx) {
    runAutoApproval();
    const where = ctx.user.role === "lab" ? "lab_id" : ctx.user.role === "admin" ? null : "client_id";
    const rows = where
      ? all(`SELECT * FROM jobs WHERE ${where} = ? ORDER BY started_at DESC`, ctx.user.id)
      : all("SELECT * FROM jobs ORDER BY started_at DESC");
    return rows.map((j) => jobShape(j));
  },

  getJob(ctx, { id }) {
    runAutoApproval();
    const j = one("SELECT * FROM jobs WHERE id = ?", id);
    if (!j) throw new Error("not-found");
    return { job: jobShape(j, true) };
  },

  approveMilestone(ctx, { milestoneId }) {
    const m = one("SELECT * FROM milestones WHERE id = ?", milestoneId);
    if (!m) throw new Error("not-found");
    run("UPDATE milestones SET status = 'approved' WHERE id = ?", milestoneId);
    recomputeProgress(m.job_id);
    addActivity(m.job_id, null, "milestone", "تمت الموافقة على المرحلة: " + m.title_ar, "Milestone approved: " + m.title_en);
    return { job: jobShape(one("SELECT * FROM jobs WHERE id = ?", m.job_id), true) };
  },

  releaseMilestone(ctx, { milestoneId }) {
    const m = one("SELECT * FROM milestones WHERE id = ?", milestoneId);
    if (!m) throw new Error("not-found");
    if (m.status !== "approved") throw new Error("not-approved");
    const job = one("SELECT * FROM jobs WHERE id = ?", m.job_id);
    tx(() => {
      run("UPDATE milestones SET status = 'paid' WHERE id = ?", milestoneId);
      const existing = one("SELECT * FROM invoices WHERE job_id = ? AND status != 'paid' ORDER BY issued_at DESC", m.job_id);
      const line = { label: { ar: m.title_ar, en: m.title_en }, amount: m.amount, milestoneId: m.id };
      if (existing) {
        const items = J(existing.items, []).concat([line]);
        run("UPDATE invoices SET items = ? WHERE id = ?", JSON.stringify(items), existing.id);
      } else {
        const num = "INV-2026-" + String(one("SELECT COUNT(*) AS n FROM invoices").n + 120).padStart(4, "0");
        run(
          `INSERT INTO invoices (id,job_id,number,issued_at,due_at,status,items,paid_at) VALUES (?,?,?,?,?,?,?,?)`,
          newId("inv"), m.job_id, num, nowISO().slice(0, 10),
          new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), "due", JSON.stringify([line]), null
        );
      }
      const open = all("SELECT status FROM milestones WHERE job_id = ?", m.job_id);
      if (open.every((x) => x.status === "paid")) run("UPDATE jobs SET status = 'closed', progress = 100 WHERE id = ?", m.job_id);
      addActivity(m.job_id, null, "payment", "تم صرف مبلغ المرحلة: " + m.title_ar, "Milestone payment released: " + m.title_en);
    });
    recomputeProgress(m.job_id);
    return { job: jobShape(one("SELECT * FROM jobs WHERE id = ?", m.job_id), true), jobId: job.id };
  },

  requestRevision(ctx, { milestoneId, note }) {
    const m = one("SELECT * FROM milestones WHERE id = ?", milestoneId);
    if (!m) throw new Error("not-found");
    run("UPDATE milestones SET status = 'pending' WHERE id = ?", milestoneId);
    addActivity(m.job_id, null, "revision", "طلب تعديل على المرحلة: " + (note || ""), "Revision requested: " + (note || ""));
    return { job: jobShape(one("SELECT * FROM jobs WHERE id = ?", m.job_id), true) };
  },

  approveHours(ctx, { ids }) {
    const list = (ids || []).filter(Boolean);
    if (!list.length) return { approved: 0 };
    tx(() => {
      for (const id of list) {
        const l = one("SELECT * FROM work_logs WHERE id = ?", id);
        if (!l) continue;
        run("UPDATE work_logs SET status = 'approved', approved_at = ? WHERE id = ?", nowISO(), id);
        addActivity(l.job_id, null, "log", "العميل اعتمد ساعات مسجلة", "Client approved logged hours");
      }
    });
    return { approved: list.length };
  },

  disputeHours(ctx, { id, note }) {
    const l = one("SELECT * FROM work_logs WHERE id = ?", id);
    if (!l) throw new Error("not-found");
    run("UPDATE work_logs SET status = 'disputed', note = ? WHERE id = ?", note || "", id);
    addActivity(l.job_id, null, "log", "العميل اعترض على ساعات: " + (note || ""), "Client disputed hours: " + (note || ""));
    return { ok: true };
  },

  logTime(ctx, payload) {
    const id = newId("log");
    run(
      `INSERT INTO work_logs (id,job_id,date,task_ar,task_en,hours,billable,status,approved_at) VALUES (?,?,?,?,?,?,?,?,?)`,
      id, payload.jobId, payload.date || nowISO().slice(0, 10), payload.task || "", payload.task || "",
      Number(payload.hours || 0), payload.billable === false ? 0 : 1, "pending", null
    );
    return { log: logShape(one("SELECT * FROM work_logs WHERE id = ?", id)) };
  },

  listInvoices(ctx) {
    const where = ctx.user.role === "lab" ? "lab_id" : ctx.user.role === "admin" ? null : "client_id";
    const jobs = where
      ? all(`SELECT id FROM jobs WHERE ${where} = ?`, ctx.user.id)
      : all("SELECT id FROM jobs");
    const ids = jobs.map((j) => j.id);
    if (!ids.length) return [];
    return all(`SELECT * FROM invoices WHERE job_id IN (${ids.map(() => "?").join(",")}) ORDER BY issued_at DESC`, ...ids).map(invoiceShape);
  },

  getInvoice(ctx, { id }) {
    const inv = invoiceShape(one("SELECT * FROM invoices WHERE id = ?", id));
    if (!inv) throw new Error("not-found");
    return { invoice: inv, job: jobShape(one("SELECT * FROM jobs WHERE id = ?", inv.jobId)) };
  },

  payInvoice(ctx, { id }) {
    const inv = one("SELECT * FROM invoices WHERE id = ?", id);
    if (!inv) throw new Error("not-found");
    run("UPDATE invoices SET status = 'paid', paid_at = ? WHERE id = ?", nowISO(), id);
    addActivity(inv.job_id, null, "invoice", "تم دفع الفاتورة " + inv.number, "Invoice paid: " + inv.number);
    return { invoice: invoiceShape(one("SELECT * FROM invoices WHERE id = ?", id)) };
  },

  /* ---------- reports ---------- */
  listReports(ctx) {
    const where = ctx.user.role === "lab" ? "lab_id" : ctx.user.role === "admin" ? null : "client_id";
    const jobs = where ? all(`SELECT id FROM jobs WHERE ${where} = ?`, ctx.user.id) : all("SELECT id FROM jobs");
    const ids = jobs.map((j) => j.id);
    if (!ids.length) return [];
    return all(`SELECT * FROM reports WHERE job_id IN (${ids.map(() => "?").join(",")}) ORDER BY issued_at DESC`, ...ids)
      .map((r) => ({ ...reportShape(r), job: jobShape(one("SELECT * FROM jobs WHERE id = ?", r.job_id)) }));
  },

  getReport(ctx, { id }) {
    const r = one("SELECT * FROM reports WHERE id = ?", id);
    if (!r) throw new Error("not-found");
    return { report: reportShape(r), job: jobShape(one("SELECT * FROM jobs WHERE id = ?", r.job_id)) };
  },

  submitReport(ctx, { jobId, title, summary, results, files, status }) {
    const existing = one("SELECT * FROM reports WHERE job_id = ? ORDER BY version DESC", jobId);
    const version = existing ? existing.version + 1 : 1;
    const id = existing && existing.status === "draft" ? existing.id : newId("rep");
    const payload = [title, title, version, nowISO().slice(0, 10), status || "delivered",
      summary || "", summary || "", JSON.stringify(files || []), JSON.stringify(results || [])];
    tx(() => {
      if (existing && existing.status === "draft") {
        run("UPDATE reports SET title_ar=?,title_en=?,version=?,issued_at=?,status=?,summary_ar=?,summary_en=?,files=?,results=? WHERE id=?",
          ...payload, id);
      } else {
        run(`INSERT INTO reports (id,job_id,title_ar,title_en,version,issued_at,status,summary_ar,summary_en,files,results)
             VALUES (?,?,?,?,?,?,?,?,?,?,?)`, id, jobId, ...payload);
      }
      run("UPDATE jobs SET status = 'delivered', progress = 100 WHERE id = ?", jobId);
      addActivity(jobId, null, "report", "تم تسليم التقرير للعميل", "Report delivered to the client");
    });
    return { report: reportShape(one("SELECT * FROM reports WHERE id = ?", id)) };
  },

  /* ---------- lab side ---------- */
  labDashboard(ctx) {
    runAutoApproval();
    const uid = ctx.user.id;
    const bids = all("SELECT * FROM bids WHERE lab_id = ?", uid).map(bidShape);
    const jobs = all("SELECT * FROM jobs WHERE lab_id = ? ORDER BY started_at DESC", uid).map((j) => jobShape(j));
    const open = all("SELECT * FROM requests WHERE status = 'open' ORDER BY created_at DESC").map((r) => requestShape(r));
    const earned = all("SELECT * FROM invoices WHERE job_id IN (SELECT id FROM jobs WHERE lab_id = ?)", uid)
      .map(invoiceShape).filter((i) => i.status === "paid").reduce((n, i) => n + i.total, 0);
    const pending = all("SELECT * FROM invoices WHERE job_id IN (SELECT id FROM jobs WHERE lab_id = ?)", uid)
      .map(invoiceShape).filter((i) => i.status !== "paid").reduce((n, i) => n + i.total, 0);
    const awaiting = all(
      `SELECT m.* FROM milestones m JOIN jobs j ON j.id = m.job_id WHERE j.lab_id = ? AND m.status = 'in_review'`, uid
    ).map(milestoneShape);
    return {
      stats: { open: open.length, bids: bids.filter((b) => b.status === "sent").length, active: jobs.filter((j) => j.status === "active").length, earned, pending },
      bids: bids.slice(0, 4),
      jobs: jobs.slice(0, 4),
      requests: open.slice(0, 3),
      awaiting
    };
  },

  listOpenRequests(ctx) {
    const uid = ctx.user.id;
    return all("SELECT * FROM requests WHERE status = 'open' ORDER BY created_at DESC").map((r) => {
      const mine = one("SELECT id, status, amount FROM bids WHERE request_id = ? AND lab_id = ?", r.id, uid);
      return { ...requestShape(r), myBid: mine ? { id: mine.id, status: mine.status, amount: mine.amount } : null };
    });
  },

  listMyBids(ctx) {
    return all("SELECT * FROM bids WHERE lab_id = ? ORDER BY created_at DESC", ctx.user.id).map(bidShape);
  },

  placeBid(ctx, payload) {
    const r = one("SELECT * FROM requests WHERE id = ?", payload.requestId);
    if (!r) throw new Error("not-found");
    if (r.status !== "open") throw new Error("closed");
    if (one("SELECT id FROM bids WHERE request_id = ? AND lab_id = ?", r.id, ctx.user.id)) throw new Error("already-bid");
    const id = newId("bid");
    run(
      `INSERT INTO bids (id,request_id,lab_id,amount,days,msg_ar,msg_en,milestones,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      id, r.id, ctx.user.id, Number(payload.amount || 0), Number(payload.days || 0),
      payload.message || "", payload.message || "",
      JSON.stringify(payload.milestones && payload.milestones.length
        ? payload.milestones
        : [{ ar: "التنفيذ", en: "Delivery", amount: Number(payload.amount || 0) }]),
      "sent", nowISO()
    );
    addActivity(null, r.id, "bid", "وصل عرض جديد على الطلب", "A new bid arrived on the request");
    return { bid: bidShape(one("SELECT * FROM bids WHERE id = ?", id)) };
  },

  getEarnings(ctx) {
    const uid = ctx.user.id;
    const jobs = all("SELECT * FROM jobs WHERE lab_id = ?", uid);
    const invoices = all(
      `SELECT * FROM invoices WHERE job_id IN (SELECT id FROM jobs WHERE lab_id = ?) ORDER BY issued_at DESC`, uid
    ).map((row) => {
      const inv = invoiceShape(row);
      const job = one("SELECT * FROM jobs WHERE id = ?", row.job_id);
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
    const s = settings();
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
        id: i.id, amount: i.total, at: i.paidAt || i.issuedAt, job: jobShape(one("SELECT * FROM jobs WHERE id = ?", i.jobId))
      }))
    };
  },

  /* ---------- support: Odoo helpdesk.ticket ---------- */
  listTickets(ctx) {
    const where = ctx.user.role === "admin" ? null : "requester_id";
    const rows = where
      ? all(`SELECT * FROM tickets WHERE ${where} = ? ORDER BY updated_at DESC`, ctx.user.id)
      : all("SELECT * FROM tickets ORDER BY updated_at DESC");
    return rows.map((t) => ticketShape(t));
  },

  getTicket(ctx, { id }) {
    const t = one("SELECT * FROM tickets WHERE id = ?", id);
    if (!t) throw new Error("not-found");
    return { ticket: ticketShape(t, true) };
  },

  createTicket(ctx, { subject, category, priority, jobId, message }) {
    const id = newId("tk");
    tx(() => {
      run(
        `INSERT INTO tickets (id,subject_ar,subject_en,category,priority,status,requester_id,assignee_ar,assignee_en,job_id,created_at,updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        id, subject, subject, category || "general", priority || "normal", "open", ctx.user.id,
        "دعم معمل", "Mamal support", jobId || null, nowISO(), nowISO()
      );
      if (message) {
        run("INSERT INTO ticket_messages (id,ticket_id,author,body,body_en,created_at) VALUES (?,?,?,?,?,?)",
          newId("tmsg"), id, ctx.user.id, message, message, nowISO());
      }
    });
    return { ticket: ticketShape(one("SELECT * FROM tickets WHERE id = ?", id), true) };
  },

  replyTicket(ctx, { id, body }) {
    const t = one("SELECT * FROM tickets WHERE id = ?", id);
    if (!t) throw new Error("not-found");
    run("INSERT INTO ticket_messages (id,ticket_id,author,body,body_en,created_at) VALUES (?,?,?,?,?,?)",
      newId("tmsg"), id, ctx.user.id, body, body, nowISO());
    run("UPDATE tickets SET updated_at = ?, status = CASE WHEN status = 'closed' THEN 'open' ELSE status END WHERE id = ?", nowISO(), id);
    return { ticket: ticketShape(one("SELECT * FROM tickets WHERE id = ?", id), true) };
  },

  closeTicket(ctx, { id }) {
    run("UPDATE tickets SET status = 'closed', updated_at = ? WHERE id = ?", nowISO(), id);
    return { ticket: ticketShape(one("SELECT * FROM tickets WHERE id = ?", id), true) };
  },

  /* ---------- profile ---------- */
  getProfile(ctx) {
    return { user: userShape(ctx.user) };
  },

  saveProfile(ctx, payload) {
    run(
      `UPDATE users SET name_ar=?, name_en=?, phone=?, org_ar=?, org_en=?, city_ar=?, city_en=?, about_ar=?, about_en=? WHERE id=?`,
      payload.name || ctx.user.name_ar, payload.name || ctx.user.name_en, payload.phone || ctx.user.phone,
      payload.org || ctx.user.org_ar, payload.org || ctx.user.org_en, payload.city || ctx.user.city_ar,
      payload.city || ctx.user.city_en, payload.about || ctx.user.about_ar, payload.about || ctx.user.about_en,
      ctx.user.id
    );
    return { user: userShape(one("SELECT * FROM users WHERE id = ?", ctx.user.id)) };
  },

  /* ---------- admin ---------- */
  adminOverview() {
    runAutoApproval();
    const s = settings();
    const users = one("SELECT COUNT(*) AS n FROM users").n;
    const labs = one("SELECT COUNT(*) AS n FROM users WHERE role='lab'").n;
    const requests = one("SELECT COUNT(*) AS n FROM requests").n;
    const openRequests = one("SELECT COUNT(*) AS n FROM requests WHERE status='open'").n;
    const jobs = one("SELECT COUNT(*) AS n FROM jobs").n;
    const gmv = one("SELECT COALESCE(SUM(total),0) AS n FROM (SELECT value AS total FROM jobs)").n;
    const paid = all("SELECT * FROM invoices").map(invoiceShape).filter((i) => i.status === "paid");
    const revenue = Math.round(paid.reduce((n, i) => n + i.total, 0) * (Number(s.commission) / 100));
    const tickets = one("SELECT COUNT(*) AS n FROM tickets WHERE status != 'closed'").n;
    const bids = one("SELECT COUNT(*) AS n FROM bids").n;
    return {
      stats: { users, labs, requests, openRequests, jobs, gmv, revenue, tickets, bids },
      recentRequests: all("SELECT * FROM requests ORDER BY created_at DESC LIMIT 5").map((r) => requestShape(r)),
      recentTickets: all("SELECT * FROM tickets ORDER BY updated_at DESC LIMIT 4").map((t) => ticketShape(t)),
      settings: s
    };
  },

  adminUsers() {
    return all("SELECT * FROM users ORDER BY role, joined").map((u) => ({ ...userShape(u), jobs: one("SELECT COUNT(*) AS n FROM jobs WHERE lab_id = ? OR client_id = ?", u.id, u.id).n }));
  },

  adminRequests() {
    return all("SELECT * FROM requests ORDER BY created_at DESC").map((r) => requestShape(r));
  },

  adminTickets() {
    return all("SELECT * FROM tickets ORDER BY updated_at DESC").map((t) => ticketShape(t));
  },

  adminSettings() {
    return settings();
  },

  adminSetUserStatus(ctx, { id, status }) {
    run("UPDATE users SET status = ? WHERE id = ?", status, id);
    return { user: userShape(one("SELECT * FROM users WHERE id = ?", id)) };
  },

  adminReassignJob(ctx, { jobId, labId }) {
    run("UPDATE jobs SET lab_id = ? WHERE id = ?", labId, jobId);
    addActivity(jobId, null, "assign", "تم تحويل المشروع لمعمل آخر", "Job reassigned to another lab");
    return { job: jobShape(one("SELECT * FROM jobs WHERE id = ?", jobId)) };
  },

  adminCloseTicket(ctx, { id }) {
    run("UPDATE tickets SET status = 'closed', updated_at = ? WHERE id = ?", nowISO(), id);
    return { ticket: ticketShape(one("SELECT * FROM tickets WHERE id = ?", id)) };
  },

  adminSaveSettings(ctx, payload) {
    tx(() => {
      for (const [k, v] of Object.entries(payload || {})) {
        run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", k, JSON.stringify(v));
      }
    });
    return { settings: settings() };
  }
};

export const handlerNames = Object.keys(handlers);
