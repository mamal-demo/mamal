/* Screen 2 — client dashboard */
import { t, L, num, money, date } from "../i18n.js";
import { html, icon, btn, badge, pageHead, kpi, emptyState } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

const JOB_TONE = { active: "brand", in_review: "amber", delivered: "green", closed: "slate" };

export async function render(ctx) {
  const { lang } = ctx;
  const data = await api.clientDashboard();
  const s = data.stats;

  return {
    title: `${t("dash.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({
        title: t("dash.title"),
        sub: t("dash.sub"),
        actions: btn(t("dash.newRequest"), { variant: "primary", iconName: "plus", attrs: `data-go="${path("new-request", { lang })}"` })
      })}

      <div class="kpi-row">
        ${kpi({ label: t("dash.openRequests"), value: num(s.openRequests), note: t("dash.bidsWaiting") + ": " + num(s.bids), iconName: "layers", tone: "blue" })}
        ${kpi({ label: t("dash.activeJobs"), value: num(s.activeJobs), iconName: "briefcase" })}
        ${kpi({ label: t("dash.due"), value: money(s.due), iconName: "wallet", tone: s.due ? "amber" : "green" })}
        ${kpi({ label: t("nav.reports"), value: num(s.reports), iconName: "file-text", tone: "green" })}
      </div>

      <div class="dash-grid">
        <div class="dash-main">
          <div class="card">
            <div class="card-head">
              <h3>${t("dash.action")}</h3>
              <p class="muted">${t("dash.actionSub")}</p>
            </div>
            ${data.milestones.length
              ? html`<div class="action-list">
                  ${data.milestones.map(
                    (m) => html`<a class="action-item" href="${path("job", { lang, id: m.jobId })}">
                      <span class="action-item__ic">${icon("badge-check")}</span>
                      <div class="action-item__body">
                        <strong>${L(m.title)}</strong>
                        <span>${money(m.amount)} · ${t("common.hours", { n: num(m.hours) })}</span>
                      </div>
                      <span class="action-item__cta">${t("dash.approve")} ${icon("chevron-left")}</span>
                    </a>`
                  )}
                </div>`
              : html`<div class="pad">${emptyState({ iconName: "check-circle", title: t("dash.noAction"), text: t("dash.actionSub") })}</div>`}
          </div>

          <div class="card">
            <div class="card-head">
              <h3>${t("dash.jobs")}</h3>
              <a class="link" href="${path("requests", { lang })}">${t("common.viewAll")}</a>
            </div>
            <div class="job-list">
              ${data.jobs.length
                ? data.jobs.map(
                    (j) => html`<a class="job-row" href="${path("job", { lang, id: j.id })}">
                      <div class="job-row__main">
                        <strong>${L(j.title)}</strong>
                        <span class="muted">${L(j.lab.name)} · ${date(j.dueAt)}</span>
                      </div>
                      <div class="job-row__bar"><span style="width:${j.progress}%"></span></div>
                      <div class="job-row__end">
                        ${badge(t("status." + j.status), JOB_TONE[j.status] || "slate")}
                        <span class="muted">${money(j.value)}</span>
                      </div>
                    </a>`
                  )
                : html`<div class="pad">${emptyState({ iconName: "briefcase", title: t("common.empty"), text: t("reqs.emptySub") })}</div>`}
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <h3>${t("dash.requests")}</h3>
              <a class="link" href="${path("requests", { lang })}">${t("common.viewAll")}</a>
            </div>
            <div class="table-wrap">
              <table class="table">
                <thead><tr>
                  <th>${t("reqs.colTitle")}</th><th>${t("reqs.colBids")}</th><th>${t("reqs.colBudget")}</th><th>${t("reqs.colStatus")}</th>
                </tr></thead>
                <tbody>
                  ${data.requests.length
                    ? data.requests.map(
                        (r) => html`<tr class="rowlink" data-go="${path("request", { lang, id: r.id })}">
                          <td><div class="who-name">${L(r.title)}</div><div class="who-sub">${date(r.createdAt)}</div></td>
                          <td>${badge(t("reqs.openBids", { n: num(r.bidsCount) }), r.bidsCount ? "brand" : "slate")}</td>
                          <td class="num">${money(r.budgetMin)} – ${money(r.budgetMax)}</td>
                          <td>${badge(t("status." + r.status), r.status === "open" ? "amber" : "green")}</td>
                        </tr>`
                      )
                    : html`<tr><td colspan="4">${emptyState({ iconName: "layers", title: t("reqs.empty"), text: t("reqs.emptySub") })}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <aside class="dash-aside">
          <div class="card">
            <div class="card-head"><h3>${t("dash.activity")}</h3></div>
            <ul class="feed">
              ${data.activity.map(
                (a) => html`<li class="feed__item">
                  <span class="feed__dot"></span>
                  <div><p>${L(a.text)}</p><time>${date(a.createdAt)}</time></div>
                </li>`
              )}
            </ul>
          </div>
        </aside>
      </div>
    </div>`,

    mount(root) {
      root.querySelectorAll("[data-go]").forEach((el) =>
        el.addEventListener("click", () => { location.hash = el.getAttribute("data-go"); })
      );
    }
  };
}
