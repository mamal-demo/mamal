/* Screen 10 — lab dashboard */
import { t, L, num, money, date } from "../i18n.js";
import { html, icon, btn, badge, pageHead, kpi, emptyState } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

const JOB_TONE = { active: "brand", in_review: "amber", delivered: "green", closed: "slate" };

export async function render(ctx) {
  const { lang } = ctx;
  const d = await api.labDashboard();
  const s = d.stats;

  return {
    title: `${t("lab.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({
        title: t("lab.title"),
        sub: t("lab.sub"),
        actions: btn(t("nav.feed"), { variant: "primary", iconName: "search", attrs: `data-go="${path("feed", { lang })}"` })
      })}

      <div class="kpi-row">
        ${kpi({ label: t("lab.open"), value: num(s.open), iconName: "layers", tone: "blue" })}
        ${kpi({ label: t("lab.myBids"), value: num(s.bids), iconName: "send" })}
        ${kpi({ label: t("lab.active"), value: num(s.active), iconName: "briefcase", tone: "amber" })}
        ${kpi({ label: t("lab.earned"), value: money(s.earned), note: t("lab.pending") + ": " + money(s.pending), iconName: "wallet", tone: "green" })}
      </div>

      <div class="dash-grid">
        <div class="dash-main">
          <div class="card">
            <div class="card-head"><h3>${t("lab.awaiting")}</h3></div>
            ${d.awaiting.length
              ? html`<div class="action-list">
                  ${d.awaiting.map(
                    (m) => html`<a class="action-item" href="${path("job", { lang, id: m.jobId })}">
                      <span class="action-item__ic">${icon("clock")}</span>
                      <div class="action-item__body">
                        <strong>${L(m.title)}</strong>
                        <span>${money(m.amount)} · ${t("common.hours", { n: num(m.hours) })}</span>
                      </div>
                      <span class="action-item__cta">${t("lab.viewJob")} ${icon("chevron-left")}</span>
                    </a>`
                  )}
                </div>`
              : html`<div class="pad">${emptyState({ iconName: "check-circle", title: t("dash.noAction"), text: t("lab.awaiting") })}</div>`}
          </div>

          <div class="card">
            <div class="card-head"><h3>${t("lab.latestBids")}</h3><a class="link" href="${path("bids", { lang })}">${t("common.viewAll")}</a></div>
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>${t("bids.colRequest")}</th><th>${t("bids.colAmount")}</th><th>${t("bids.colStatus")}</th></tr></thead>
                <tbody>
                  ${d.bids.map(
                    (b) => html`<tr class="rowlink" data-go="${path("request", { lang, id: b.requestId })}">
                      <td><div class="who-name">${L(b.request?.title)}</div><div class="who-sub">${date(b.createdAt)}</div></td>
                      <td class="num">${money(b.amount)}</td>
                      <td>${badge(t("status." + b.status), b.status === "won" ? "green" : b.status === "lost" ? "slate" : "brand")}</td>
                    </tr>`
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <aside class="dash-aside">
          <div class="card">
            <div class="card-head"><h3>${t("lab.feedPreview")}</h3><a class="link" href="${path("feed", { lang })}">${t("common.viewAll")}</a></div>
            <div class="mini-list">
              ${d.requests.map(
                (r) => html`<a class="mini" href="${path("request", { lang, id: r.id })}">
                  <strong>${L(r.title)}</strong>
                  <span class="muted">${money(r.budgetMin)} – ${money(r.budgetMax)} · ${date(r.deadline)}</span>
                </a>`
              )}
            </div>
          </div>
          <div class="card">
            <div class="card-head"><h3>${t("dash.jobs")}</h3></div>
            <div class="mini-list">
              ${d.jobs.map(
                (j) => html`<a class="mini" href="${path("job", { lang, id: j.id })}">
                  <strong>${L(j.title)}</strong>
                  <span class="muted">${L(j.client.name)} · ${badge(t("status." + j.status), JOB_TONE[j.status] || "slate")}</span>
                </a>`
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>`,
    mount(root) {
      root.querySelectorAll("[data-go]").forEach((el) => el.addEventListener("click", () => { location.hash = el.getAttribute("data-go"); }));
    }
  };
}
