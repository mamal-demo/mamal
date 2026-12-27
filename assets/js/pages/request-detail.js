/* Screen 5 — request detail with bids received */
import { t, L, num, money, date } from "../i18n.js";
import { html, icon, btn, badge, avatar, pageHead, toast, openModal, emptyState } from "../ui.js";
import { path } from "../router.js";
import * as api from "../api.js";

export async function render(ctx) {
  const { lang } = ctx;
  const { request, bids } = await api.getRequest(ctx.route.id);
  const cheapest = Math.min(...bids.map((b) => b.amount));
  const fastest = Math.min(...bids.map((b) => b.days));

  return {
    title: `${L(request.title)} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({
        title: L(request.title),
        sub: `${t("rd.posted", { date: date(request.createdAt) })} · ${L(request.city)}`,
        actions: request.status === "awarded"
          ? btn(t("rd.openJob"), { variant: "primary", attrs: `id="open-job"` })
          : badge(t("status." + request.status), "amber"),
        crumbs: html`<a href="${path("requests", { lang })}">${t("reqs.title")}</a>`
      })}

      <div class="rd-grid">
        <div class="card pad">
          <h3 class="card-title">${t("common.details")}</h3>
          <dl class="review">
            <div><dt>${t("nreq.sample")}</dt><dd>${L(request.sample)}</dd></div>
            <div><dt>${t("nreq.tests")}</dt><dd class="chips">${request.tests.map((x) => html`<span class="chip">${x.code} · ${L(x.name)}</span>`)}</dd></div>
            <div><dt>${t("nreq.quantity")}</dt><dd>${num(request.quantity)} ${L(request.unit)}</dd></div>
            <div><dt>${t("common.deadline")}</dt><dd>${date(request.deadline)}</dd></div>
            <div><dt>${t("common.budget")}</dt><dd>${money(request.budgetMin)} – ${money(request.budgetMax)}</dd></div>
          </dl>
          <p class="rd-desc">${L(request.desc)}</p>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>${t("rd.bids")}</h3>
            <p class="muted">${t("rd.bidsSub")}</p>
          </div>
          ${bids.length
            ? html`<div class="bid-list">
                ${bids.map(
                  (b) => html`<div class="bid ${b.status === "won" ? "is-won" : b.status === "lost" ? "is-lost" : ""}">
                    <div class="bid__head">
                      ${avatar(L(b.lab.name), { size: "md" })}
                      <div class="bid__who">
                        <strong>${L(b.lab.name)} ${b.lab.verified ? icon("badge-check", "vbadge") : ""}</strong>
                        <span class="muted">${L(b.lab.city)} · ${icon("star")} ${num(b.lab.rating)} (${num(b.lab.reviews)})</span>
                      </div>
                      <div class="bid__price">
                        <strong>${money(b.amount)}</strong>
                        <span class="muted">${t("rd.days", { n: num(b.days) })}</span>
                      </div>
                    </div>
                    <p class="bid__msg">${L(b.message)}</p>
                    <div class="bid__ms">
                      ${b.milestones.map(
                        (m, i) => html`<span class="ms-pill"><em>${i + 1}</em> ${L(m)} <b>${money(m.amount || 0)}</b></span>`
                      )}
                    </div>
                    <div class="bid__foot">
                      <div class="chips">
                        ${b.amount === cheapest ? badge(t("rd.compare"), "green") : ""}
                        ${b.days === fastest ? badge(t("rd.fastest"), "blue") : ""}
                        ${b.status === "won" ? badge(t("status.won"), "green") : ""}
                        ${b.status === "lost" ? badge(t("status.lost"), "slate") : ""}
                      </div>
                      ${b.status === "sent" && request.status === "open"
                        ? btn(t("rd.accept"), { variant: "primary", size: "sm", attrs: `data-accept="${b.id}"` })
                        : ""}
                    </div>
                  </div>`
                )}
              </div>`
            : html`<div class="pad">${emptyState({ iconName: "send", title: t("rd.noBids"), text: t("rd.noBidsSub") })}</div>`}
        </div>
      </div>
    </div>`,

    mount(root) {
      const openJob = root.querySelector("#open-job");
      if (openJob) openJob.addEventListener("click", async () => {
        const jobs = await api.listJobs();
        const job = jobs.find((j) => j.requestId === request.id);
        if (job) location.hash = path("job", { lang, id: job.id });
      });

      root.querySelectorAll("[data-accept]").forEach((b) =>
        b.addEventListener("click", () => {
          const bidId = b.getAttribute("data-accept");
          const bid = bids.find((x) => x.id === bidId);
          openModal({
            title: t("rd.acceptTitle"),
            body: `<p class="modal__text">${t("rd.acceptBody", { lab: L(bid.lab.name), amount: money(bid.amount) })}</p>`,
            actions: [
              { label: t("common.cancel"), variant: "ghost", close: true },
              {
                label: t("rd.acceptOk"),
                variant: "primary",
                onClick: async () => {
                  try {
                    const { job } = await api.acceptBid(bidId);
                    toast(t("rd.accepted"));
                    location.hash = path("job", { lang, id: job.id });
                  } catch (e) {
                    toast(t("toast.error"), "error");
                  }
                }
              }
            ]
          });
        })
      );
    }
  };
}
