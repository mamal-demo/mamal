/**
 * Field check — asks the live Odoo database which of the fields the app writes
 * actually exist, before the seed runs. Nothing is created.
 *
 *   ODOO_URL=... ODOO_DB=... ODOO_USER=... ODOO_API_KEY=... node tools/odoo-check.mjs
 */
import { call, uid, version } from "../server/odoo.mjs";

const MODELS = {
  "res.partner": ["name", "email", "phone", "city", "is_company", "ref", "comment"],
  "product.product": ["name", "default_code", "list_price", "type", "description"],
  "project.project": ["name", "partner_id", "description", "date_start", "date", "privacy_visibility",
    "allow_milestones", "allow_timesheets", "allow_task_dependencies", "account_id"],
  "project.task": ["name", "project_id", "partner_id", "allocated_hours", "description", "date_deadline", "milestone_id"],
  "project.milestone": ["name", "project_id", "deadline", "is_reached"],
  "account.analytic.line": ["name", "project_id", "task_id", "unit_amount", "amount", "date", "account_id"],
  "account.move": ["name", "ref", "invoice_origin", "partner_id", "invoice_date", "invoice_date_due", "state", "amount_total", "move_type", "invoice_line_ids"],
  "account.move.line": ["name", "price_unit", "quantity", "move_id", "product_id", "tax_ids"],
  "account.tax": ["name", "amount", "amount_type", "type_tax_use", "invoice_repartition_line_ids"],
  "helpdesk.ticket": ["name", "partner_id", "description", "priority", "stage_id"],
  "ir.config_parameter": ["key", "value"]
};

const main = async () => {
  const v = await version();
  const me = await uid();
  console.log(`Odoo ${v.server_version} · uid ${me}`);
  let missing = 0;
  for (const [model, wanted] of Object.entries(MODELS)) {
    let fields;
    try {
      fields = await call(model, "fields_get", [], { attributes: ["type", "required", "readonly"] });
    } catch (err) {
      console.log(`\n${model}: NOT AVAILABLE (${err.message})`);
      missing += wanted.length;
      continue;
    }
    const gone = wanted.filter((f) => !fields[f]);
    console.log(`\n${model}: ${gone.length ? `missing ${gone.join(", ")}` : "all fields present"}`);
    missing += gone.length;
  }
  const taxes = await call("account.tax", "search_read", [[["type_tax_use", "=", "sale"]]], { fields: ["name", "amount"], limit: 10 });
  console.log(`\nsale taxes: ${taxes.map((t) => `${t.name}=${t.amount}%`).join(", ") || "none"}`);
  console.log(missing ? `\n${missing} field(s) to reconcile` : "\nno field problems");
};

main().catch((err) => { console.error("check failed:", err.message); process.exit(1); });
