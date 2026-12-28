/**
 * Move the app's data block out of fields Odoo shows and into x_mamal_block,
 * a custom field no view displays, so opening a project, task, ticket or
 * product shows nothing raw.
 *
 *   node tools/clean-blocks.mjs copy    # description -> x_mamal_block (keeps description)
 *   node tools/clean-blocks.mjs clear   # empty the description once the app reads the new field
 *
 * Both steps are idempotent. Run copy, deploy the app that reads x_mamal_block,
 * then clear.
 */
import { call, searchRead, write } from "../server/odoo.mjs";

const MODELS = [
  ["project.project", "REQ"], ["project.project", "JOB"],
  ["project.task", "BID"], ["project.task", "MS"], ["project.task", "REP"],
  ["helpdesk.ticket", "TK"], ["product.product", "TST"]
];

async function ensureField(model) {
  const [im] = await searchRead("ir.model", [["model", "=", model]], ["id"]);
  const found = await searchRead("ir.model.fields", [["model_id", "=", im.id], ["name", "=", "x_mamal_block"]], ["id"]);
  if (found.length) return found[0].id;
  return call("ir.model.fields", "create", [{ model_id: im.id, name: "x_mamal_block", field_description: "Mamal block", ttype: "text" }]);
}

const mode = process.argv[2] || "copy";

const main = async () => {
  for (const [model, tag] of MODELS) {
    await ensureField(model);
    const recs = await searchRead(model, [["description", "like", `[MAMAL:${tag}]`]], ["id", "description", "x_mamal_block"]);
    let done = 0;
    for (const r of recs) {
      if (mode === "copy") {
        if (r.x_mamal_block) { done++; continue; }
        await write(model, r.id, { x_mamal_block: r.description });
      } else {
        if (!r.x_mamal_block) { console.log(`  skip ${model}#${r.id}: no block copied yet`); continue; }
        await write(model, r.id, { description: false });
      }
      done++;
    }
    const left = await searchRead(model, [["description", "like", `[MAMAL:${tag}]`]], ["id"]);
    const held = await searchRead(model, [["x_mamal_block", "like", `[MAMAL:${tag}]`]], ["id"]);
    console.log(`${mode} ${model} ${tag}: ${recs.length} found, ${done} done, in field ${held.length}, still in description ${left.length}`);
  }
};

main().catch((e) => { console.error(e.message, e.odoo ? JSON.stringify(e.odoo).slice(0, 300) : ""); process.exit(1); });
