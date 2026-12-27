/* Screen 14 — deliver the report (lab) */
import { t, L, num, money, date } from "../i18n.js";
import { html, icon, btn, badge, pageHead, toast } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

export async function render(ctx) {
  const { lang } = ctx;
  const { job } = await api.getJob(ctx.route.id);

  return {
    title: `${t("submit.title")} · ${t("app.name")}`,
    node: html`<div class="container page page--narrow">
      ${pageHead({
        title: t("submit.title"),
        sub: t("submit.sub"),
        crumbs: html`<a href="${path("job", { lang, id: job.id })}">${L(job.title)}</a>`
      })}

      <div class="card pad">
        <div class="submit-head">
          <div>
            <h3>${L(job.title)}</h3>
            <p class="muted">${L(job.client.name)} · ${L(job.client.org)}</p>
          </div>
          ${badge(t("status." + job.status), "brand")}
        </div>

        <label class="field">
          <span class="label">${t("submit.reportTitle")}</span>
          <input class="input" id="r-title" value="${t("submit.title")} — ${L(job.title)}" />
        </label>

        <label class="field">
          <span class="label">${t("submit.summary")}</span>
          <textarea class="textarea" id="r-summary" rows="4" placeholder="${t("submit.summaryPh")}"></textarea>
        </label>

        <div class="field">
          <span class="label">${t("submit.results")}</span>
          <div class="res-rows" id="res-rows">
            ${[1, 2, 3].map(
              (i) => html`<div class="res-row">
                <input class="input" data-label="${i}" placeholder="${t("submit.resultLabel")}" />
                <input class="input" data-value="${i}" placeholder="${t("submit.resultValue")}" />
              </div>`
            )}
          </div>
          <button class="btn btn--ghost btn--sm" id="add-row" type="button">${icon("plus")} ${t("submit.addRow")}</button>
        </div>

        <div class="field">
          <span class="label">${t("submit.files")}</span>
          <div class="file-rows" id="file-rows">
            <input class="input" data-file="1" placeholder="${t("submit.filePh")}" />
          </div>
          <button class="btn btn--ghost btn--sm" id="add-file" type="button">${icon("plus")} ${t("submit.addFile")}</button>
        </div>

        <p class="form-error" id="r-error" hidden></p>
        <div class="form-actions">
          ${btn(t("submit.send"), { variant: "primary", iconName: "send", attrs: 'id="deliver"' })}
        </div>
      </div>
    </div>`,

    mount(root) {
      let rowsN = 3;
      let filesN = 1;
      root.querySelector("#add-row").addEventListener("click", () => {
        rowsN += 1;
        const div = document.createElement("div");
        div.className = "res-row";
        div.innerHTML = `<input class="input" data-label="${rowsN}" placeholder="${t("submit.resultLabel")}" /><input class="input" data-value="${rowsN}" placeholder="${t("submit.resultValue")}" />`;
        root.querySelector("#res-rows").appendChild(div);
      });
      root.querySelector("#add-file").addEventListener("click", () => {
        filesN += 1;
        const input = document.createElement("input");
        input.className = "input";
        input.setAttribute("data-file", String(filesN));
        input.placeholder = t("submit.filePh");
        root.querySelector("#file-rows").appendChild(input);
      });

      root.querySelector("#deliver").addEventListener("click", async (e) => {
        const err = root.querySelector("#r-error");
        const title = root.querySelector("#r-title").value.trim();
        const summary = root.querySelector("#r-summary").value.trim();
        if (!title) { err.textContent = t("submit.errTitle"); err.hidden = false; return; }
        if (!summary) { err.textContent = t("submit.errSummary"); err.hidden = false; return; }

        const results = [...root.querySelectorAll(".res-row")]
          .map((row) => ({
            label: { ar: row.querySelector("[data-label]").value, en: row.querySelector("[data-label]").value },
            value: { ar: row.querySelector("[data-value]").value, en: row.querySelector("[data-value]").value }
          }))
          .filter((x) => x.label.ar || x.value.ar);
        const files = [...root.querySelectorAll("[data-file]")]
          .map((i) => i.value.trim())
          .filter(Boolean)
          .map((name) => ({ name, kind: name.split(".").pop() }));

        e.target.disabled = true;
        await api.submitReport({ jobId: job.id, title, summary, results, files, status: "delivered" });
        toast(t("submit.sent"));
        location.hash = path("job", { lang, id: job.id });
      });
    }
  };
}
