/* Screen 15 — lab earnings */
import { t, L, num, money, date, monthLabel } from "../i18n.js";
import { html, icon, btn, badge, pageHead, kpi, emptyState } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

export async function render(ctx) {
  const { lang } = ctx;
  const e = await api.getEarnings();
  const peak = Math.max(1, ...e.months.map((m) => m.total));

  return {
    title: `${t("earn.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({ title: t("earn.title"), sub: t("earn.sub") })}

      <div class="kpi-row">
        ${kpi({ label: t("earn.paid"), value: money(e.paid), iconName: "wallet", tone: "green" })}
        ${kpi({ label: t("earn.due"), value: money(e.due), iconName: "clock", tone: e.due ? "amber" : "slate" })}
        ${kpi({ label: t("earn.commission"), value: money(e.commission), iconName: "percent", tone: "blue" })}
        ${kpi({ label: t("earn.net"), value: money(e.net), iconName: "chart" })}
      </div>

      <div class="dash-grid">
        <div class="dash-main">
          <div class="card">
            <div class="card-head"><h3>${t("earn.months")}</h3><p class="muted">${t("earn.cycle", { cycle: L(e.payoutCycle) })}</p></div>
            <div class="chart">
              ${e.months.map(
                (m) => html`<div class="chart__col">
                  <span class="chart__val">${money(m.total)}</span>
                  <div class="chart__bar" style="height:${Math.max(6, Math.round((m.total / peak) * 100))}%"></div>
                  <span class="chart__label">${monthLabel(m.month)}</span>
                </div>`
              )}
            </div>
          </div>

          <div class="card">
            <div class="card-head"><h3>${t("earn.invoices")}</h3></div>
            ${e.invoices.length
              ? html`<div class="table-wrap"><table class="table">
                  <thead><tr>
                    <th>${t("earn.colNumber")}</th><th>${t("earn.colJob")}</th><th>${t("earn.colIssued")}</th>
                    <th class="num">${t("earn.colTotal")}</th><th>${t("earn.colStatus")}</th>
                  </tr></thead>
                  <tbody>
                    ${e.invoices.map(
                      (i) => html`<tr>
                        <td><div class="who-name">${i.number}</div><div class="who-sub">${date(i.issuedAt)}</div></td>
                        <td>${L(i.job?.title)}</td>
                        <td class="muted">${date(i.issuedAt)}</td>
                        <td class="num">${money(i.total)}</td>
                        <td>${badge(t("status." + i.status), i.status === "paid" ? "green" : "amber")}</td>
                      </tr>`
                    )}
                  </tbody>
                </table></div>`
              : html`<div class="pad">${emptyState({ iconName: "wallet", title: t("earn.empty"), text: t("earn.emptySub") })}</div>`}
            <p class="note">${icon("info")} ${t("earn.vatNote")}</p>
          </div>
        </div>

        <aside class="dash-aside">
          <div class="card">
            <div class="card-head"><h3>${t("earn.payouts")}</h3></div>
            <ul class="payout-list">
              ${e.payouts.map(
                (p) => html`<li class="payout-row">
                  <span class="payout-row__ic">${icon("check-circle")}</span>
                  <div><strong>${money(p.amount)}</strong><span class="muted">${L(p.job?.title)}</span></div>
                  <time>${date(p.at)}</time>
                </li>`
              )}
            </ul>
          </div>
        </aside>
      </div>
    </div>`
  };
}
