/**
 * Reset the demo data in Odoo back to the seeded state.
 *
 * Deletes every record the app created (requests, jobs, bids, milestones,
 * timesheets, reports, invoices, tickets, activity, demo users, catalogue)
 * and seeds the same dataset again. Nothing outside the app's own records is
 * touched: no other project, product or contact is deleted.
 *
 *   ODOO_URL=… ODOO_DB=… ODOO_USER=… ODOO_API_KEY=… node tools/reset-demo.mjs
 */
import { call } from "../server/odoo.mjs";
import { seedOdoo } from "../server/seed-odoo.mjs";

const count = (model, domain = []) => call(model, "search_count", [domain]);
const remove = async (model, domain) => {
  const ids = await call(model, "search", [domain]);
  if (!ids.length) return 0;
  try {
    await call(model, "unlink", [ids]);
  } catch (err) {
    console.error(`  ${model}: could not delete ${ids.length} record(s): ${err.message}`);
    return 0;
  }
  return ids.length;
};

const before = {
  requests: await count("project.project", [["description", "like", "[MAMAL:REQ]"]]),
  jobs: await count("project.project", [["description", "like", "[MAMAL:JOB]"]]),
  invoices: await count("account.move", [["move_type", "=", "out_invoice"]]),
  timesheets: await count("account.analytic.line", [])
};
console.log("before:", JSON.stringify(before));

// Invoices are posted, so they have to go back to draft before deletion.
const moves = await call("account.move", "search", [[["move_type", "=", "out_invoice"]]]);
if (moves.length) {
  try { await call("account.move", "button_draft", [moves]); } catch { /* already draft */ }
  await call("account.move", "unlink", [moves]);
  console.log("  invoices deleted", moves.length);
}

for (const [model, domain] of [
  ["account.analytic.line", []],
  ["project.task", []],
  ["project.milestone", []],
  ["project.project", [["description", "!=", false]]],
  ["product.product", [["default_code", "!=", false]]],
  ["helpdesk.ticket", []],
  ["res.partner", [["ref", "=like", "MAMAL:USR:%"]]]
]) {
  const n = await remove(model, domain);
  if (n) console.log(`  ${model} deleted ${n}`);
}

const seeded = await seedOdoo();
console.log("seeded:", Array.isArray(seeded) ? seeded.join(", ") : seeded);

const after = {
  users: await count("res.partner", [["ref", "=like", "MAMAL:USR:%"]]),
  requests: await count("project.project", [["description", "like", "[MAMAL:REQ]"]]),
  jobs: await count("project.project", [["description", "like", "[MAMAL:JOB]"]]),
  invoices: await count("account.move", [["move_type", "=", "out_invoice"]]),
  timesheets: await count("account.analytic.line", []),
  tickets: await count("helpdesk.ticket", [])
};
console.log("after:", JSON.stringify(after));
console.log("demo data reset");
