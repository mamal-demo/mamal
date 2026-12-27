/* Screen 13 — lab active jobs */
import { t, L, num, money, date } from "../i18n.js";
import { html, btn, badge, pageHead, emptyState } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

const TONE = { active: "brand", in_review: "amber", delivered: "green", closed: "slate" };

export async function render(ctx) {
  const { lang } = ctx;
  const rows = await api.listJobs();

  return {
    title: `${t("jobs.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({ title: t("jobs.title"), sub: t("jobs.sub") })}
      ${rows.length
        ? html`<div class="jobs-grid">
            ${rows.map(
              (j) => html`<div class="card job-card">
                <div class="job-card__top">
                  <div>
                    <h3>${L(j.title)}</h3>
                    <p class="muted">${L(j.client.name)} · ${L(j.client.org)}</p>
                  </div>
                  ${badge(t("status." + j.status), TONE[j.status] || "slate")}
                </div>
                <div class="job-card__stats">
                  <div><span>${t("jobs.value")}</span><strong>${money(j.value)}</strong></div>
                  <div><span>${t("jobs.ms", { n: num(j.milestones.length) })}</span><strong>${num(j.progress)}%</strong></div>
                  <div><span>${t("common.deadline")}</span><strong>${date(j.dueAt)}</strong></div>
                </div>
                <div class="progress"><span style="width:${j.progress}%"></span></div>
                <div class="job-card__foot">
                  <a class="btn btn--ghost btn--sm" href="${path("job", { lang, id: j.id })}">${t("lab.viewJob")}</a>
                  ${j.status === "active" ? html`<a class="btn btn--primary btn--sm" href="${path("submit", { lang, id: j.id })}">${t("jobs.deliver")}</a>` : ""}
                </div>
              </div>`
            )}
          </div>`
        : html`<div class="card pad">${emptyState({ iconName: "briefcase", title: t("jobs.empty"), text: t("jobs.emptySub") })}</div>`}
    </div>`
  };
}
