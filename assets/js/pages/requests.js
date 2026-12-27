/* Screen 4 — my requests (client) */
import { t, L, num, money, date } from "../i18n.js";
import { html, btn, badge, pageHead, emptyState } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

export async function render(ctx) {
  const { lang } = ctx;
  const rows = await api.listMyRequests();

  return {
    title: `${t("reqs.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({
        title: t("reqs.title"),
        sub: t("reqs.sub"),
        actions: btn(t("reqs.new"), { variant: "primary", iconName: "plus", attrs: `data-go="${path("new-request", { lang })}"` })
      })}
      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>${t("reqs.colTitle")}</th>
              <th>${t("reqs.colTests")}</th>
              <th>${t("reqs.colBids")}</th>
              <th>${t("reqs.colBudget")}</th>
              <th>${t("reqs.colDeadline")}</th>
              <th>${t("reqs.colStatus")}</th>
              <th></th>
            </tr></thead>
            <tbody>
              ${rows.length
                ? rows.map(
                    (r) => html`<tr>
                      <td>
                        <div class="who-name">${L(r.title)}</div>
                        <div class="who-sub">${L(r.sample)} · ${num(r.quantity)} ${L(r.unit)}</div>
                      </td>
                      <td><div class="chips">${r.tests.map((x) => html`<span class="chip">${x.code}</span>`)}</div></td>
                      <td>${badge(t("reqs.openBids", { n: num(r.bidsCount) }), r.bidsCount ? "brand" : "slate")}</td>
                      <td class="num">${money(r.budgetMin)} – ${money(r.budgetMax)}</td>
                      <td class="muted">${date(r.deadline)}</td>
                      <td>${badge(t("status." + r.status), r.status === "open" ? "amber" : "green")}</td>
                      <td class="row-actions">
                        <a class="btn btn--ghost btn--sm" href="${path("request", { lang, id: r.id })}">${t("common.open")}</a>
                      </td>
                    </tr>`
                  )
                : html`<tr><td colspan="7">${emptyState({
                    iconName: "layers",
                    title: t("reqs.empty"),
                    text: t("reqs.emptySub"),
                    action: btn(t("reqs.new"), { variant: "primary", attrs: `data-go="${path("new-request", { lang })}"` })
                  })}</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>`,

    mount(root) {
      root.querySelectorAll("[data-go]").forEach((el) =>
        el.addEventListener("click", () => { location.hash = el.getAttribute("data-go"); })
      );
    }
  };
}
