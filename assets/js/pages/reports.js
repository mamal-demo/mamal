/* Screen 7 — delivered reports */
import { t, L, num, date } from "../i18n.js";
import { html, icon, btn, badge, pageHead, emptyState, openModal } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

export async function render(ctx) {
  const { lang } = ctx;
  const rows = await api.listReports();

  const open = (r) =>
    openModal({
      title: L(r.title),
      wide: true,
      body: `<div class="rep-modal">
        <div class="rep-modal__meta">
          <span>${t("rep.version", { n: num(r.version) })}</span>
          <span>${t("rep.issued", { date: date(r.issuedAt) })}</span>
          <span>${L(r.job.lab.name)}</span>
        </div>
        <p class="rep-modal__sum">${L(r.summary)}</p>
        <h4>${t("rep.results")}</h4>
        <table class="table"><tbody>
          ${(r.results || []).map(
            (x) => `<tr><td>${L(x.label)}</td><td class="num"><b>${L(x.value)}</b></td></tr>`
          ).join("")}
        </tbody></table>
        <h4>${t("rep.files")}</h4>
        <div class="chips">${(r.files || []).map((f) => `<span class="chip">${f.name}</span>`).join("")}</div>
      </div>`,
      actions: [{ label: t("common.close"), variant: "ghost" }]
    });

  return {
    title: `${t("rep.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({ title: t("rep.title"), sub: t("rep.sub") })}
      ${rows.length
        ? html`<div class="rep-grid">
            ${rows.map(
              (r) => html`<div class="card rep-card">
                <div class="rep-card__top">
                  <span class="rep-card__ic">${icon("file-text")}</span>
                  <div class="rep-card__title">
                    <strong>${L(r.title)}</strong>
                    <span class="muted">${L(r.job.lab.name)}</span>
                  </div>
                  ${badge(t(r.status === "draft" ? "status.draft" : "status.delivered"), r.status === "draft" ? "amber" : "green")}
                </div>
                <p class="rep-card__sum">${L(r.summary)}</p>
                <div class="rep-card__foot">
                  <span class="muted">${t("rep.version", { n: num(r.version) })} · ${date(r.issuedAt)}</span>
                  <button class="btn btn--ghost btn--sm" data-report="${r.id}">${t("rep.view")}</button>
                </div>
              </div>`
            )}
          </div>`
        : html`<div class="card pad">${emptyState({ iconName: "file-text", title: t("rep.empty"), text: t("rep.emptySub") })}</div>`}
    </div>`,

    mount(root) {
      root.querySelectorAll("[data-report]").forEach((b) =>
        b.addEventListener("click", () => {
          const r = rows.find((x) => x.id === b.getAttribute("data-report"));
          if (r) open(r);
        })
      );
    }
  };
}
