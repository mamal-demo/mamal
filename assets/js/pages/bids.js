/* Screen 12 — my bids (lab) */
import { t, L, num, money, date } from "../i18n.js";
import { html, btn, badge, pageHead, emptyState } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

export async function render(ctx) {
  const { lang } = ctx;
  const rows = await api.listMyBids();
  const won = rows.filter((b) => b.status === "won").length;

  return {
    title: `${t("bids.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({
        title: t("bids.title"),
        sub: t("bids.sub"),
        actions: html`${badge(t("bids.won", { n: num(won) }), "green")}
          ${btn(t("nav.feed"), { variant: "ghost", attrs: `data-go="${path("feed", { lang })}"` })}`
      })}
      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>${t("bids.colRequest")}</th><th>${t("bids.colAmount")}</th><th>${t("bids.colDays")}</th>
              <th>${t("feed.ms")}</th><th>${t("bids.colStatus")}</th><th></th>
            </tr></thead>
            <tbody>
              ${rows.length
                ? rows.map(
                    (b) => html`<tr>
                      <td>
                        <div class="who-name">${L(b.request?.title)}</div>
                        <div class="who-sub">${[L(b.request?.client?.org), date(b.createdAt)].filter(Boolean).join(" · ")}</div>
                      </td>
                      <td class="num">${money(b.amount)}</td>
                      <td class="num">${num(b.days)}</td>
                      <td><div class="chips">${(b.milestones || []).map((m, i) => html`<span class="chip">${i + 1}. ${money(m.amount || 0)}</span>`)}</div></td>
                      <td>${badge(t("status." + b.status), b.status === "won" ? "green" : b.status === "lost" ? "slate" : "brand")}</td>
                      <td class="row-actions"><a class="btn btn--ghost btn--sm" href="${path("request", { lang, id: b.requestId })}">${t("common.open")}</a></td>
                    </tr>`
                  )
                : html`<tr><td colspan="6">${emptyState({ iconName: "send", title: t("bids.empty"), text: t("bids.emptySub") })}</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>`,
    mount(root) {
      root.querySelectorAll("[data-go]").forEach((el) => el.addEventListener("click", () => { location.hash = el.getAttribute("data-go"); }));
    }
  };
}
