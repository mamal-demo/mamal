/* Screen 11 — open requests feed (lab) */
import { t, L, num, money, date, daysLeft } from "../i18n.js";
import { html, icon, btn, badge, pageHead, emptyState, openModal, toast } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

export async function render(ctx) {
  const { lang } = ctx;
  const rows = await api.listOpenRequests();

  return {
    title: `${t("feed.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({ title: t("feed.title"), sub: t("feed.sub") })}
      ${rows.length
        ? html`<div class="feed-grid">
            ${rows.map(
              (r) => html`<div class="card req-card">
                <div class="req-card__top">
                  <div>
                    <h3>${L(r.title)}</h3>
                    <p class="muted">${L(r.client.org)} · ${L(r.city)}</p>
                  </div>
                  ${badge(t("common.deadline") + " " + date(r.deadline), "amber")}
                </div>
                <div class="chips">${r.tests.map((x) => html`<span class="chip chip--strong">${x.code}</span>`)}</div>
                <p class="req-card__desc">${L(r.desc)}</p>
                <div class="req-card__meta">
                  <div><span>${t("nreq.quantity")}</span><strong>${num(r.quantity)} ${L(r.unit)}</strong></div>
                  <div><span>${t("common.budget")}</span><strong>${money(r.budgetMin)} – ${money(r.budgetMax)}</strong></div>
                  <div><span>${t("feed.competing", { n: num(r.bidsCount) })}</span><strong>${date(r.createdAt)}</strong></div>
                </div>
                <div class="req-card__foot">
                  ${r.myBid
                    ? html`<span class="yourbid">${t("feed.yourBid", { amount: money(r.myBid.amount) })}</span>
                        ${badge(t("status." + r.myBid.status), "brand")}`
                    : btn(t("feed.bid"), { variant: "primary", size: "sm", attrs: `data-bid="${r.id}"` })}
                </div>
              </div>`
            )}
          </div>`
        : html`<div class="card pad">${emptyState({ iconName: "search", title: t("feed.empty"), text: t("feed.emptySub") })}</div>`}
    </div>`,

    mount(root) {
      root.querySelectorAll("[data-bid]").forEach((b) =>
        b.addEventListener("click", () => {
          const r = rows.find((x) => x.id === b.getAttribute("data-bid"));
          const suggested = Math.round(((r.budgetMin + r.budgetMax) / 2) / 100) * 100;
          openModal({
            title: t("feed.bidTitle", { title: L(r.title) }),
            wide: true,
            body: `<div class="form-row">
                <label class="field"><span class="label">${t("feed.amount")}</span>
                  <div class="input-group"><input class="input" id="b-amount" type="number" min="1" step="100" value="${suggested}" /><span class="input-suffix">${t("common.egp")}</span></div>
                </label>
                <label class="field"><span class="label">${t("feed.days")}</span>
                  <input class="input" id="b-days" type="number" min="1" value="${r.tests[0] ? r.tests[0].turnaround : 5}" />
                </label>
              </div>
              <div class="field">
                <span class="label">${t("feed.ms")}</span>
                <p class="hint">${t("feed.msHint")}</p>
                <div class="ms-inputs">
                  <input class="input" id="b-ms1" placeholder="1" value="50" type="number" />
                  <input class="input" id="b-ms2" placeholder="2" value="50" type="number" />
                </div>
              </div>
              <label class="field"><span class="label">${t("feed.msg")}</span>
                <textarea class="textarea" id="b-msg" rows="3" placeholder="${t("feed.msgPh")}"></textarea>
              </label>
              <p class="form-error" id="b-error" hidden></p>`,
            actions: [
              { label: t("common.cancel"), variant: "ghost" },
              { label: t("feed.send"), variant: "primary", onClick: async () => {
                  const err = document.getElementById("b-error");
                  const fail = (key) => { err.textContent = t(key); err.hidden = false; return true; };
                  const amount = Number(document.getElementById("b-amount").value);
                  const days = Number(document.getElementById("b-days").value);
                  const p1 = Number(document.getElementById("b-ms1").value || 0);
                  const p2 = Number(document.getElementById("b-ms2").value || 0);
                  if (!amount) return fail("feed.errAmount");
                  if (!days) return fail("feed.errDays");
                  if (p1 + p2 !== 100) return fail("feed.errMs");
                  try {
                    await api.placeBid({
                      requestId: r.id, amount, days,
                      message: document.getElementById("b-msg").value,
                      milestones: [
                        { ar: "التنفيذ والقياس", en: "Run and measure", amount: Math.round((amount * p1) / 100) },
                        { ar: "التقرير النهائي", en: "Final report", amount: Math.round((amount * p2) / 100) }
                      ]
                    });
                    toast(t("feed.sent"));
                    ctx.rerender();
                  } catch (e) {
                    fail(e.code === "already-bid" ? "feed.bidExists" : "toast.error");
                  }
                } }
            ]
          });
        })
      );
    }
  };
}
