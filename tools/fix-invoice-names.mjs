/**
 * One-off repair: invoices used to carry the app's link tag inside `ref`
 * ("Reference"), and Odoo builds a move's display name as "name (ref)" — so
 * every invoice read INV/2026/00001 ([MAMAL:INV] {"id":"inv-1", ...). This
 * moves the tag to invoice_origin ("Origin", Other Info tab, not shown on the
 * invoice form) and clears ref, so the name a customer or judge sees is just
 * the invoice number.
 *
 * Safe to re-run: it only touches out_invoice records whose ref still holds a
 * tag. Posted invoices are set back to draft for the write and re-posted.
 *
 *   ODOO_URL=... ODOO_DB=... ODOO_USER=... ODOO_API_KEY=... node tools/fix-invoice-names.mjs
 */
import { call, searchRead, write } from "../server/odoo.mjs";

const main = async () => {
  const recs = await searchRead("account.move",
    [["move_type", "=", "out_invoice"], ["ref", "like", "[MAMAL:INV]"]],
    ["name", "ref", "invoice_origin", "state", "display_name"]);
  console.log(`${recs.length} invoice(s) still carry the tag in ref`);
  let fixed = 0;
  for (const r of recs) {
    const wasPosted = r.state === "posted";
    if (wasPosted) await call("account.move", "button_draft", [[r.id]]);
    await write("account.move", r.id, { invoice_origin: r.ref, ref: false });
    if (wasPosted) await call("account.move", "action_post", [[r.id]]);
    const after = await searchRead("account.move", [["id", "=", r.id]], ["display_name", "state", "invoice_origin"]);
    console.log(`  #${r.id} ${JSON.stringify(r.display_name).slice(0, 60)} -> ${JSON.stringify(after[0].display_name)} [${after[0].state}]`);
    fixed += 1;
  }
  const left = await searchRead("account.move", [["move_type", "=", "out_invoice"], ["ref", "like", "[MAMAL:INV]"]], ["id"]);
  const all = await searchRead("account.move", [["move_type", "=", "out_invoice"]], ["display_name"]);
  const dirty = all.filter((m) => String(m.display_name).includes("MAMAL:"));
  console.log(`fixed ${fixed}; ref tags left ${left.length}; display names still containing a tag: ${dirty.length}`);
  all.forEach((m) => console.log("  ", JSON.stringify(m.display_name)));
};

main().catch((e) => { console.error(e.message, e.odoo ? JSON.stringify(e.odoo).slice(0, 400) : ""); process.exit(1); });
