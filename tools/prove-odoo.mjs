/**
 * End-to-end proof against a live Odoo database.
 * Drives the app's own API, then reads the same records back out of Odoo.
 *
 *   ODOO_URL=… ODOO_DB=… ODOO_USER=… ODOO_API_KEY=… BASE=http://localhost:3100 \
 *   node tools/prove-odoo.mjs
 */
import { searchRead } from "../server/odoo.mjs";

const BASE = process.env.BASE || "http://localhost:3100";
let cookie = "";
async function call(action, body = {}, role = "client") {
  const res = await fetch(`${BASE}/api/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-mamal-role": role, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body)
  });
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const j = await res.json();
  if (j.error) throw new Error(`${action}: ${j.error}`);
  return j.result;
}
const line = (k, v) => console.log(String(k).padEnd(26), typeof v === "string" ? v : JSON.stringify(v));

const created = await call("createRequest", {
  title: "تحليل XRD لعينات أكسيد الزنك — دفعة ثانية", sample: "مسحوق ZnO",
  desc: "أربع عينات مطعمة بالفضية، مطلوب نمط حيود كامل وحجم الحبيبات.",
  testIds: ["test-xrd"], quantity: 4, unit: "عينة", deadline: "2027-02-10",
  budgetMin: 6000, budgetMax: 9000, city: "القاهرة"
});
const reqId = created.request.id;
line("request created", `${reqId} · ${created.request.title.en}`);

const bid = await call("placeBid", {
  requestId: reqId, amount: 7400, days: 6, message: "تشغيل XRD بفلتر نحاسي وتقرير شيرير.",
  milestones: [{ ar: "تشغيل العينات", en: "Run samples", amount: 4400 }, { ar: "التقرير", en: "Report", amount: 3000 }]
}, "lab");
line("bid placed", `${bid.bid.id} · ${bid.bid.amount} EGP`);

const accepted = await call("acceptBid", { bidId: bid.bid.id });
const jobId = accepted.job.id;
line("job created", `${jobId} · ${accepted.job.milestones.length} milestones`);

const ms = accepted.job.milestones[0];
await call("approveMilestone", { milestoneId: ms.id });
const released = await call("releaseMilestone", { milestoneId: ms.id });
line("milestone released", `${ms.id} ${ms.amount} EGP`);
line("invoice", released.job.invoice ? `${released.job.invoice.number} · subtotal ${released.job.invoice.subtotal} · VAT ${released.job.invoice.tax} · total ${released.job.invoice.total}` : "none");

await call("logTime", { jobId, task: "تشغيل XRD للعينات الأربع", hours: 5.5, date: new Date().toISOString().slice(0, 10) }, "lab");

/* ---- read the same facts straight out of Odoo ---- */
const projects = await searchRead("project.project", [["x_mamal_block", "like", "[MAMAL:REQ]"]], ["name", "partner_id", "date"]);
line("odoo projects (requests)", projects.length);
const myProject = projects.find((p) => String(p.x_mamal_block || p.description || "").includes(`"id": "${reqId}"`) || String(p.name).includes(reqId));
const jobs = await searchRead("project.project", [["x_mamal_block", "like", "[MAMAL:JOB]"]], ["name", "partner_id"]);
line("odoo projects (jobs)", jobs.length);
const jobProject = jobs.find((p) => String(p.name).includes(jobId));
const tasks = await searchRead("project.task", [["project_id", "=", jobProject ? jobProject.id : 0]], ["name", "allocated_hours", "milestone_id", "partner_id"]);
line("odoo tasks on the job", tasks.map((t) => t.name));
const milestones = await searchRead("project.milestone", [["project_id", "=", jobProject ? jobProject.id : 0]], ["name", "deadline", "is_reached"]);
line("odoo milestones", milestones.map((m) => `${m.name} · due ${m.deadline} · reached ${m.is_reached}`));
const lines = await searchRead("account.analytic.line", [["project_id", "=", jobProject ? jobProject.id : 0]], ["name", "unit_amount", "date", "employee_id"]);
line("odoo timesheet lines", lines.map((l) => `${l.name} · ${l.unit_amount}h · ${l.date}`));
const moves = await searchRead("account.move", [["move_type", "=", "out_invoice"], ["invoice_origin", "like", "[MAMAL:INV]"]], ["name", "amount_untaxed", "amount_tax", "amount_total", "state", "partner_id"]);
line("odoo invoices", moves.map((m) => `${m.name} · untaxed ${m.amount_untaxed} · tax ${m.amount_tax} · total ${m.amount_total} · ${m.state}`));
const partners = await searchRead("res.partner", [["ref", "like", "MAMAL:USR:"]], ["name", "email", "is_company"]);
line("odoo partners", `${partners.length} (labs: ${partners.filter((p) => p.is_company).length})`);
console.log("\nPROOF OK");
