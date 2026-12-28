/**
 * Odoo store — the app's records, as Odoo records.
 *
 *   users      res.partner        (ref = MAMAL:USR:<id>, labs are companies)
 *   tests      product.product    (default_code = XRD/SEM/…, list_price in EGP)
 *   requests   project.project    (one project per request)
 *   bids       project.task       (task on the request project)
 *   jobs       project.project    (one project per awarded job)
 *   milestones project.milestone  + project.task carrying hours and scope
 *   work logs  account.analytic.line (timesheet hours)
 *   reports    project.task       (task on the job project)
 *   invoices   account.move       (customer invoice, 14% VAT line tax)
 *   tickets    helpdesk.ticket    (+ messages kept in the ticket block)
 *   settings   ir.config_parameter
 *
 * Odoo has no field for a few of the app's attributes (Arabic titles,
 * milestone amounts, approval state). Those travel in a small JSON block
 * inside the record's description/comment: [MAMAL:XX]…[/MAMAL:XX].
 */
import { searchRead, search, create, write, call, block, readBlock, stripBlock, withBlock, odooConfig } from "./odoo.mjs";

const CACHE_MS = 1500;
let cache = { at: 0, data: new Map() };

function invalidate() { cache = { at: 0, data: new Map() }; }

async function cached(key, fn) {
  const fresh = Date.now() - cache.at < CACHE_MS && cache.data.has(key);
  if (fresh) return cache.data.get(key);
  const value = await fn();
  cache.data.set(key, value);
  cache.at = Date.now();
  return value;
}

const PARTNER_REF = "MAMAL:USR:";

// The app's data block lives in a custom field no Odoo view shows, so a
// customer or a judge opening a project, task, ticket or product never sees
// the raw JSON. Reads fall back to the old description field.
const BLOCK_FIELD = "x_mamal_block";
const blockOf = (rec, tag) => readBlock(rec[BLOCK_FIELD], tag) || readBlock(rec.description, tag);
const usrRef = (id) => `${PARTNER_REF}${id}`;
const idFromRef = (ref) => String(ref || "").startsWith(PARTNER_REF) ? String(ref).slice(PARTNER_REF.length) : null;

/* ---------------- partners ---------------- */
const userBlock = (row) => ({
  id: row.id, name_ar: row.name_ar, role: row.role,
  org_ar: row.org_ar, org_en: row.org_en, city_ar: row.city_ar, city_en: row.city_en,
  status: row.status, joined: row.joined, rating: row.rating, reviews: row.reviews,
  about_ar: row.about_ar, about_en: row.about_en, specialties: row.specialties,
  verified: row.verified ? 1 : 0, logo: row.logo, pass_hash: row.pass_hash
});

function decodeUser(rec) {
  const b = readBlock(rec.comment, "USR") || {};
  return {
    id: b.id || idFromRef(rec.ref),
    name_ar: b.name_ar || rec.name, name_en: rec.name,
    email: rec.email || "", pass_hash: b.pass_hash || "",
    role: b.role || (rec.is_company ? "lab" : "client"),
    org_ar: b.org_ar || "", org_en: b.org_en || "",
    city_ar: b.city_ar || rec.city || "", city_en: b.city_en || rec.city || "",
    phone: rec.phone || "", status: b.status || "active", joined: b.joined || "",
    rating: b.rating || 0, reviews: b.reviews || 0,
    about_ar: b.about_ar || "", about_en: b.about_en || "",
    specialties: b.specialties || "", verified: b.verified || 0, logo: b.logo || ""
  };
}

const encodeUser = (row) => ({
  name: row.name_en || row.name_ar || row.email,
  email: row.email || false,
  phone: row.phone || false,
  city: row.city_en || row.city_ar || false,
  is_company: row.role === "lab",
  ref: usrRef(row.id),
  comment: block("USR", userBlock(row))
});

/* ---------------- catalogue ---------------- */
const encodeTest = (row) => ({
  name: row.name_en || row.code,
  default_code: row.code,
  list_price: Number(row.base_price || 0),
  type: "service",
  [BLOCK_FIELD]: block("TST", {
    id: row.id, name_ar: row.name_ar, category: row.category,
    unit_ar: row.unit_ar, unit_en: row.unit_en, turnaround: row.turnaround,
    desc_ar: row.desc_ar, desc_en: row.desc_en
  })
});

const decodeTest = (rec) => {
  const b = blockOf(rec, "TST") || {};
  return {
    id: b.id || `test-${rec.id}`, code: rec.default_code || "", name_ar: b.name_ar || rec.name, name_en: rec.name,
    category: b.category || "", unit_ar: b.unit_ar || "", unit_en: b.unit_en || "",
    base_price: rec.list_price || 0, turnaround: b.turnaround || 0,
    desc_ar: b.desc_ar || "", desc_en: b.desc_en || ""
  };
};

/* ---------------- projects: requests and jobs ---------------- */
const decodeProject = (rec, tag) => {
  const b = blockOf(rec, tag) || {};
  return { ...b, odoo_id: rec.id, partner_odoo: rec.partner_id ? rec.partner_id[0] : null };
};

const encodeRequest = (row, partnerId) => ({
  name: `REQ ${row.id} · ${row.title_en || row.title_ar || ""}`.slice(0, 120),
  partner_id: partnerId || false,
  [BLOCK_FIELD]: block("REQ", {
    id: row.id, client_id: row.client_id, title_ar: row.title_ar, title_en: row.title_en,
    sample_ar: row.sample_ar, sample_en: row.sample_en, desc_ar: row.desc_ar, desc_en: row.desc_en,
    test_ids: row.test_ids, quantity: row.quantity, unit_ar: row.unit_ar, unit_en: row.unit_en,
    deadline: row.deadline, budget_min: row.budget_min, budget_max: row.budget_max,
    city_ar: row.city_ar, city_en: row.city_en, status: row.status, created_at: row.created_at
  }),
  date_start: (row.created_at || "").slice(0, 10) || false,
  date: row.deadline || false,
  privacy_visibility: "employees",
  allow_milestones: true,
  allow_timesheets: true,
  allow_task_dependencies: true
});

const encodeJob = (row, partnerId) => ({
  name: `JOB ${row.id} · ${row.title_en || row.title_ar || ""}`.slice(0, 120),
  partner_id: partnerId || false,
  [BLOCK_FIELD]: block("JOB", {
    id: row.id, request_id: row.request_id, client_id: row.client_id, lab_id: row.lab_id,
    title_ar: row.title_ar, title_en: row.title_en, status: row.status, value: row.value,
    started_at: row.started_at, due_at: row.due_at, progress: row.progress, created_at: row.created_at
  }),
  date_start: (row.started_at || "").slice(0, 10) || false,
  date: row.due_at || false,
  privacy_visibility: "employees",
  allow_milestones: true,
  allow_timesheets: true,
  allow_task_dependencies: true
});

/* ---------------- tasks: bids, milestones, reports ---------------- */
const encodeBid = (row, projectId, labPartner) => ({
  name: `BID · ${row.amount} EGP · ${row.lab_id}`,
  project_id: projectId,
  partner_id: labPartner || false,
  allocated_hours: Number(row.days || 0) * 8,
  [BLOCK_FIELD]: block("BID", {
    id: row.id, request_id: row.request_id, lab_id: row.lab_id, amount: row.amount, days: row.days,
    msg_ar: row.msg_ar, msg_en: row.msg_en, milestones: row.milestones, status: row.status, created_at: row.created_at
  })
});

const encodeMilestoneTask = (row, projectId) => ({
  name: `MS${row.position || 1} · ${row.title_en || row.title_ar || ""}`.slice(0, 120),
  project_id: projectId,
  allocated_hours: Number(row.hours || 0),
  date_deadline: row.due_at ? `${row.due_at} 17:00:00` : false,
  [BLOCK_FIELD]: block("MS", {
    id: row.id, job_id: row.job_id, title_ar: row.title_ar, title_en: row.title_en, amount: row.amount,
    due_at: row.due_at, status: row.status, hours: row.hours, scope_ar: row.scope_ar,
    scope_en: row.scope_en, position: row.position
  })
});

const encodeReport = (row, projectId) => ({
  name: `REPORT v${row.version || 1} · ${row.title_en || row.title_ar || ""}`.slice(0, 120),
  project_id: projectId,
  [BLOCK_FIELD]: block("REP", {
    id: row.id, job_id: row.job_id, title_ar: row.title_ar, title_en: row.title_en, version: row.version,
    issued_at: row.issued_at, status: row.status, summary_ar: row.summary_ar, summary_en: row.summary_en,
    files: row.files, results: row.results
  })
});

/* ---------------- store ---------------- */
export function createOdooStore() {
  const s = {
    kind: "odoo",

    users: {
      all: () => cached("users", async () => {
        const recs = await searchRead("res.partner", [["ref", "=like", `${PARTNER_REF}%`]], ["name", "email", "phone", "city", "is_company", "ref", "comment"]);
        return recs.map(decodeUser);
      }),
      byId: async (id) => (await s.users.all()).find((u) => u.id === id) || null,
      byEmail: async (email) => (await s.users.all()).find((u) => String(u.email || "").toLowerCase() === String(email || "").trim().toLowerCase()) || null,
      insert: async (row) => {
        await create("res.partner", encodeUser(row));
        invalidate();
        return row;
      },
      update: async (id, patch) => {
        const cur = await s.users.byId(id);
        if (!cur) return null;
        const next = { ...cur, ...patch };
        const recs = await search("res.partner", [["ref", "=", usrRef(id)]]);
        if (recs.length) await write("res.partner", recs[0], encodeUser(next));
        invalidate();
        return next;
      }
    },

    tests: {
      all: () => cached("tests", async () => {
        const recs = await searchRead("product.product", [["default_code", "!=", false], ["type", "=", "service"]], ["name", "default_code", "list_price", "description"]);
        return recs.filter((r) => blockOf(r, "TST")).map(decodeTest);
      }),
      byId: async (id) => (await s.tests.all()).find((t) => t.id === id) || null,
      insert: async (row) => { await create("product.product", encodeTest(row)); invalidate(); return row; },
      update: async (id, patch) => {
        const cur = await s.tests.byId(id);
        const next = { ...cur, ...patch };
        const recs = await search("product.product", [["default_code", "=", next.code]]);
        if (recs.length) await write("product.product", recs[0], encodeTest(next));
        invalidate();
        return next;
      }
    },

    requests: {
      all: () => cached("requests", async () => {
        const recs = await searchRead("project.project", [["x_mamal_block", "like", "[MAMAL:REQ]"]], ["name", "x_mamal_block", "description", "partner_id", "date", "date_start"]);
        return recs.map((r) => decodeProject(r, "REQ"));
      }),
      byId: async (id) => (await s.requests.all()).find((r) => r.id === id) || null,
      insert: async (row) => {
        const client = await s.users.byId(row.client_id);
        const partnerId = client ? await partnerOdooId(row.client_id) : null;
        const odooId = await create("project.project", encodeRequest(row, partnerId));
        invalidate();
        return { ...row, odoo_id: odooId };
      },
      update: async (id, patch) => {
        const cur = await s.requests.byId(id);
        const next = { ...cur, ...patch };
        const partnerId = await partnerOdooId(next.client_id);
        await write("project.project", cur.odoo_id, encodeRequest(next, partnerId));
        invalidate();
        return next;
      }
    },

    jobs: {
      all: () => cached("jobs", async () => {
        const recs = await searchRead("project.project", [["x_mamal_block", "like", "[MAMAL:JOB]"]], ["name", "x_mamal_block", "description", "partner_id"]);
        return recs.map((r) => decodeProject(r, "JOB"));
      }),
      byId: async (id) => (await s.jobs.all()).find((j) => j.id === id) || null,
      insert: async (row) => {
        const partnerId = await partnerOdooId(row.client_id);
        const odooId = await create("project.project", encodeJob(row, partnerId));
        invalidate();
        return { ...row, odoo_id: odooId };
      },
      update: async (id, patch) => {
        const cur = await s.jobs.byId(id);
        const next = { ...cur, ...patch };
        const partnerId = await partnerOdooId(next.client_id);
        await write("project.project", cur.odoo_id, encodeJob(next, partnerId));
        invalidate();
        return next;
      }
    },

    bids: {
      all: () => cached("bids", async () => {
        const recs = await searchRead("project.task", [["x_mamal_block", "like", "[MAMAL:BID]"]], ["name", "x_mamal_block", "description", "project_id", "partner_id"]);
        return recs.map((r) => ({ ...(blockOf(r, "BID") || {}), odoo_id: r.id, project_odoo: r.project_id ? r.project_id[0] : null }));
      }),
      byId: async (id) => (await s.bids.all()).find((b) => b.id === id) || null,
      insert: async (row) => {
        const req = await s.requests.byId(row.request_id);
        const labPartner = await partnerOdooId(row.lab_id);
        const odooId = await create("project.task", encodeBid(row, req ? req.odoo_id : false, labPartner));
        invalidate();
        return { ...row, odoo_id: odooId };
      },
      update: async (id, patch) => {
        const cur = await s.bids.byId(id);
        const next = { ...cur, ...patch };
        await write("project.task", cur.odoo_id, {
          name: `BID · ${next.amount} EGP · ${next.lab_id}`,
          [BLOCK_FIELD]: block("BID", {
            id: next.id, request_id: next.request_id, lab_id: next.lab_id, amount: next.amount, days: next.days,
            msg_ar: next.msg_ar, msg_en: next.msg_en, milestones: next.milestones, status: next.status, created_at: next.created_at
          })
        });
        invalidate();
        return next;
      }
    },

    milestones: {
      all: () => cached("milestones", async () => {
        const ms = await searchRead("project.milestone", [["name", "!=", false]], ["name", "project_id", "deadline", "is_reached"]);
        const tasks = await searchRead("project.task", [["x_mamal_block", "like", "[MAMAL:MS]"]], ["x_mamal_block", "description", "milestone_id", "project_id"]);
        const byMilestone = new Map(tasks.map((t) => [t.milestone_id ? t.milestone_id[0] : null, t]));
        const out = [];
        for (const rec of ms) {
          const task = byMilestone.get(rec.id);
          const b = task ? blockOf(task, "MS") : null;
          if (!b) continue;
          out.push({ ...b, odoo_id: rec.id, task_odoo: task.id, project_odoo: rec.project_id ? rec.project_id[0] : null, is_reached: rec.is_reached });
        }
        return out;
      }),
      byId: async (id) => (await s.milestones.all()).find((m) => m.id === id) || null,
      insert: async (row) => {
        const job = await s.jobs.byId(row.job_id);
        const projectId = job ? job.odoo_id : false;
        const odooId = await create("project.milestone", {
          name: `${row.title_en || row.title_ar || "Milestone"} · ${row.amount} EGP`.slice(0, 120),
          project_id: projectId,
          deadline: row.due_at || false,
          is_reached: row.status === "approved" || row.status === "paid"
        });
        const taskId = await create("project.task", { ...encodeMilestoneTask(row, projectId), milestone_id: odooId });
        invalidate();
        return { ...row, odoo_id: odooId, task_odoo: taskId };
      },
      update: async (id, patch) => {
        const cur = await s.milestones.byId(id);
        const next = { ...cur, ...patch };
        await write("project.milestone", cur.odoo_id, {
          name: `${next.title_en || next.title_ar || "Milestone"} · ${next.amount} EGP`.slice(0, 120),
          deadline: next.due_at || false,
          is_reached: next.status === "approved" || next.status === "paid"
        });
        if (cur.task_odoo) {
          await write("project.task", cur.task_odoo, {
            name: `MS${next.position || 1} · ${next.title_en || next.title_ar || ""}`.slice(0, 120),
            allocated_hours: Number(next.hours || 0),
            date_deadline: next.due_at ? `${next.due_at} 17:00:00` : false,
            [BLOCK_FIELD]: block("MS", {
              id: next.id, job_id: next.job_id, title_ar: next.title_ar, title_en: next.title_en, amount: next.amount,
              due_at: next.due_at, status: next.status, hours: next.hours, scope_ar: next.scope_ar,
              scope_en: next.scope_en, position: next.position
            })
          });
        }
        invalidate();
        return next;
      }
    },

    work_logs: {
      all: () => cached("work_logs", async () => {
        const recs = await searchRead("account.analytic.line", [], ["name", "project_id", "task_id", "unit_amount", "date"]);
        const jobs = await s.jobs.all();
        return recs.map((r) => {
          const name = String(r.name || "");
          const m = /^(.*) · (pending|approved|disputed)(?: — (.*))?$/s.exec(name);
          const body = m ? m[1] : name;
          const status = m ? m[2] : "approved";
          return {
            id: `log-odoo-${r.id}`, odoo_id: r.id,
            job_id: (jobs.find((j) => j.odoo_id === (r.project_id ? r.project_id[0] : null)) || {}).id || null,
            date: r.date, task_ar: body, task_en: body, hours: r.unit_amount || 0,
            billable: 1, status, note: m && m[3] ? m[3] : "", approved_at: status === "approved" ? r.date : null,
            project_odoo: r.project_id ? r.project_id[0] : null, task_odoo: r.task_id ? r.task_id[0] : null
          };
        });
      }),
      byId: async (id) => (await s.work_logs.all()).find((l) => l.id === id) || null,
      insert: async (row) => {
        const job = await s.jobs.byId(row.job_id);
        const vals = {
          name: `${row.task_en || row.task_ar || "Work"} · ${row.status || "pending"}${row.note ? ` — ${row.note}` : ""}`,
          project_id: job ? job.odoo_id : false,
          unit_amount: Number(row.hours || 0),
          amount: 0,
          date: row.date
        };
        const project = job ? await call("project.project", "read", [[job.odoo_id]], { fields: ["account_id"] }) : [];
        if (project.length && project[0].account_id) vals.account_id = project[0].account_id[0];
        const odooId = await create("account.analytic.line", vals);
        invalidate();
        return { ...row, id: `log-odoo-${odooId}`, odoo_id: odooId };
      },
      update: async (id, patch) => {
        const cur = await s.work_logs.byId(id);
        const next = { ...cur, ...patch };
        if (cur.odoo_id) {
          await write("account.analytic.line", cur.odoo_id, {
            name: `${next.task_en || next.task_ar || "Work"} · ${next.status || "pending"}${next.note ? ` — ${next.note}` : ""}`,
            unit_amount: Number(next.hours || 0)
          });
        }
        invalidate();
        return next;
      }
    },

    reports: {
      all: () => cached("reports", async () => {
        const recs = await searchRead("project.task", [["x_mamal_block", "like", "[MAMAL:REP]"]], ["name", "x_mamal_block", "description", "project_id"]);
        return recs.map((r) => ({ ...(blockOf(r, "REP") || {}), odoo_id: r.id, project_odoo: r.project_id ? r.project_id[0] : null }));
      }),
      byId: async (id) => (await s.reports.all()).find((r) => r.id === id) || null,
      insert: async (row) => {
        const job = await s.jobs.byId(row.job_id);
        const odooId = await create("project.task", encodeReport(row, job ? job.odoo_id : false));
        invalidate();
        return { ...row, odoo_id: odooId };
      },
      update: async (id, patch) => {
        const cur = await s.reports.byId(id);
        const next = { ...cur, ...patch };
        await write("project.task", cur.odoo_id, {
          name: `REPORT v${next.version || 1} · ${next.title_en || next.title_ar || ""}`.slice(0, 120),
          [BLOCK_FIELD]: block("REP", {
            id: next.id, job_id: next.job_id, title_ar: next.title_ar, title_en: next.title_en, version: next.version,
            issued_at: next.issued_at, status: next.status, summary_ar: next.summary_ar, summary_en: next.summary_en,
            files: next.files, results: next.results
          })
        });
        invalidate();
        return next;
      }
    },

    invoices: {
      all: () => cached("invoices", async () => {
        // The block lives in invoice_origin ("Origin"), not ref: Odoo builds the
        // record's display name as "name (ref)", so a tag in ref leaks the raw
        // JSON into every place a customer or a judge sees the invoice.
        const recs = await searchRead("account.move", [["move_type", "=", "out_invoice"], ["invoice_origin", "like", "[MAMAL:INV]"]],
          ["name", "invoice_origin", "ref", "partner_id", "invoice_date", "invoice_date_due", "state", "amount_total", "invoice_line_ids"]);
        const lines = await searchRead("account.move.line", [["move_id", "in", recs.map((r) => r.id)]], ["name", "price_unit", "move_id", "quantity"]);
        return recs.map((r) => {
          const b = readBlock(r.invoice_origin, "INV") || readBlock(r.ref, "INV") || {};
          const items = lines.filter((l) => l.move_id[0] === r.id)
            .map((l) => ({ label: { ar: l.name, en: l.name }, amount: Math.round(l.price_unit * (l.quantity || 1)) }));
          return {
            ...b,
            odoo_id: r.id, number: r.name && r.name !== "/" ? r.name : b.number,
            issued_at: r.invoice_date || b.issued_at, due_at: r.invoice_date_due || b.due_at,
            status: b.status || (r.state === "posted" ? "due" : "draft"),
            items: JSON.stringify(b.items_json ? JSON.parse(b.items_json) : items),
            paid_at: b.paid_at || null
          };
        });
      }),
      byId: async (id) => (await s.invoices.all()).find((i) => i.id === id) || null,
      insert: async (row) => {
        const job = await s.jobs.byId(row.job_id);
        const partnerId = job ? await partnerOdooId(job.client_id) : false;
        const items = JSON.parse(row.items || "[]");
        const taxId = await vatTaxId();
        const odooId = await create("account.move", {
          move_type: "out_invoice",
          partner_id: partnerId,
          invoice_date: row.issued_at || false,
          invoice_date_due: row.due_at || false,
          invoice_origin: block("INV", { id: row.id, job_id: row.job_id, number: row.number, issued_at: row.issued_at, due_at: row.due_at, status: row.status, paid_at: row.paid_at, items_json: row.items }),
          invoice_line_ids: items.map((it) => [0, 0, {
            name: it.label ? `${it.label.en || it.label.ar}${it.label.ar && it.label.en ? ` / ${it.label.ar}` : ""}` : "Milestone",
            quantity: 1, price_unit: Number(it.amount || 0),
            tax_ids: taxId ? [[6, 0, [taxId]]] : [[6, 0, []]]
          }])
        });
        try { await call("account.move", "action_post", [[odooId]]); } catch { /* leave in draft */ }
        invalidate();
        return { ...row, odoo_id: odooId };
      },
      update: async (id, patch) => {
        const cur = await s.invoices.byId(id);
        const next = { ...cur, ...patch };
        try { await call("account.move", "button_draft", [[cur.odoo_id]]); } catch { /* already draft */ }
        const items = JSON.parse(next.items || "[]");
        const taxId = await vatTaxId();
        await write("account.move", cur.odoo_id, {
          invoice_origin: block("INV", { id: next.id, job_id: next.job_id, number: next.number, issued_at: next.issued_at, due_at: next.due_at, status: next.status, paid_at: next.paid_at, items_json: next.items }),
          ref: false,
          invoice_line_ids: [[5, 0, 0], ...items.map((it) => [0, 0, {
            name: it.label ? `${it.label.en || it.label.ar}` : "Milestone",
            quantity: 1, price_unit: Number(it.amount || 0),
            tax_ids: taxId ? [[6, 0, [taxId]]] : [[6, 0, []]]
          }])]
        });
        try { await call("account.move", "action_post", [[cur.odoo_id]]); } catch { /* leave in draft */ }
        invalidate();
        return next;
      }
    },

    tickets: {
      all: () => cached("tickets", async () => {
        const recs = await searchRead("helpdesk.ticket", [["x_mamal_block", "like", "[MAMAL:TK]"]], ["name", "x_mamal_block", "description", "partner_id", "priority"]);
        return recs.map((r) => ({ ...(blockOf(r, "TK") || {}), odoo_id: r.id, odoo_priority: r.priority }));
      }),
      byId: async (id) => (await s.tickets.all()).find((t) => t.id === id) || null,
      insert: async (row) => {
        const partnerId = await partnerOdooId(row.requester_id);
        const odooId = await create("helpdesk.ticket", {
          name: row.subject_en || row.subject_ar || "Ticket",
          partner_id: partnerId || false,
          [BLOCK_FIELD]: block("TK", {
            id: row.id, subject_ar: row.subject_ar, subject_en: row.subject_en, category: row.category,
            priority: row.priority, status: row.status, requester_id: row.requester_id,
            assignee_ar: row.assignee_ar, assignee_en: row.assignee_en, job_id: row.job_id,
            created_at: row.created_at, updated_at: row.updated_at, messages: []
          }),
          priority: priorityCode(row.priority)
        });
        invalidate();
        return { ...row, odoo_id: odooId };
      },
      update: async (id, patch) => {
        const cur = await s.tickets.byId(id);
        const next = { ...cur, ...patch };
        const b = readBlock((await searchRead("helpdesk.ticket", [["id", "=", cur.odoo_id]], ["x_mamal_block", "description"]))[0], "TK") || {};
        await write("helpdesk.ticket", cur.odoo_id, {
          [BLOCK_FIELD]: block("TK", { ...b, ...next, messages: b.messages || [] }),
          priority: priorityCode(next.priority)
        });
        invalidate();
        return next;
      }
    },

    ticket_messages: {
      all: () => cached("ticket_messages", async () => {
        const tickets = await s.tickets.all();
        const out = [];
        for (const t of tickets) for (const m of (t.messages || [])) out.push({ ...m, ticket_id: t.id });
        return out;
      }),
      insert: async (row) => {
        const t = await s.tickets.byId(row.ticket_id);
        if (!t) return row;
        const b = readBlock((await searchRead("helpdesk.ticket", [["id", "=", t.odoo_id]], ["x_mamal_block", "description"]))[0], "TK") || {};
        const messages = (b.messages || []).concat([{ id: row.id, author: row.author, body: row.body, body_en: row.body_en, created_at: row.created_at }]);
        await write("helpdesk.ticket", t.odoo_id, { [BLOCK_FIELD]: block("TK", { ...b, messages }) });
        invalidate();
        return row;
      }
    },

    activity: {
      all: () => cached("activity", async () => {
        const projects = await searchRead("project.project", [["x_mamal_block", "like", "[MAMAL:ACT]"]], ["x_mamal_block", "description"]);
        const out = [];
        for (const p of projects) {
          const b = readBlock(p.description, "ACT");
          for (const a of (b && b.items) || []) out.push(a);
        }
        return out;
      }),
      insert: async (row) => {
        const target = row.job_id ? await s.jobs.byId(row.job_id) : row.request_id ? await s.requests.byId(row.request_id) : null;
        if (!target) return row;
        const recs = await searchRead("project.project", [["id", "=", target.odoo_id]], ["description"]);
        const desc = recs.length ? recs[0].description : "";
        const b = readBlock(desc, "ACT") || { items: [] };
        b.items = (b.items || []).concat([{ id: row.id, job_id: row.job_id, request_id: row.request_id, kind: row.kind, text_ar: row.text_ar, text_en: row.text_en, created_at: row.created_at }]);
        await write("project.project", target.odoo_id, { description: withBlock(desc, "ACT", b) });
        invalidate();
        return row;
      }
    },

    settings: {
      all: () => cached("settings", async () => {
        const recs = await searchRead("ir.config_parameter", [["key", "like", "mamal."]], ["key", "value"]);
        const out = {};
        for (const r of recs) out[r.key.replace(/^mamal\./, "")] = r.value;
        return out;
      }),
      set: async (key, value) => {
        const recs = await search("ir.config_parameter", [["key", "=", `mamal.${key}`]]);
        if (recs.length) await write("ir.config_parameter", recs[0], { value });
        else await create("ir.config_parameter", { key: `mamal.${key}`, value });
        invalidate();
      }
    },

    columns: () => []
  };

  async function partnerOdooId(userId) {
    if (!userId) return null;
    const recs = await searchRead("res.partner", [["ref", "=", usrRef(userId)]], ["id"]);
    return recs.length ? recs[0].id : null;
  }

  async function vatTaxId() {
    return cached("vatTax", async () => {
      const pct = Number((await s.settings.all()).vat ?? 14);
      const recs = await searchRead("account.tax", [["type_tax_use", "=", "sale"], ["amount_type", "=", "percent"], ["amount", "=", pct]], ["id"]);
      if (recs.length) return recs[0].id;
      return create("account.tax", { name: `VAT ${pct}%`, amount: pct, amount_type: "percent", type_tax_use: "sale" });
    });
  }

  const priorityCode = (p) => ({ low: "0", normal: "1", high: "2", urgent: "3" }[p] || "1");

  return s;
}
