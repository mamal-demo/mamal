/* Screen 6 — job detail: milestones, hours, report, invoice */
import { t, L, num, money, date } from "../i18n.js";
import { html, icon, btn, badge, pageHead, toast, openModal, emptyState } from "../ui.js";
import { path } from "../router.js";
import { store } from "../store.js";
import * as api from "../api.js";

const MS_TONE = { pending: "slate", in_review: "amber", approved: "green", paid: "brand" };
const LOG_TONE = { pending: "amber", approved: "green", disputed: "red" };

export async function render(ctx) {
  const { lang } = ctx;
  const { job } = await api.getJob(ctx.route.id);
  const role = store.get().role;
  const isClient = role !== "lab";
  const pendingHours = job.logs.filter((l) => l.status === "pending");
  const totalHours = job.logs.reduce((n, l) => n + Number(l.hours || 0), 0);

  return {
    title: `${L(job.title)} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({
        title: L(job.title),
        sub: `${L(job.lab.name)} · ${t("job.due")} ${date(job.dueAt)}`,
        actions: html`${badge(t("status." + job.status), job.status === "active" ? "brand" : job.status === "in_review" ? "amber" : "green")}
          ${role === "lab" ? btn(t("job.report"), { variant: "primary", iconName: "file-text", attrs: `data-submit` }) : ""}`,
        crumbs: html`<a href="${path(isClient ? "dashboard" : "jobs", { lang })}">${isClient ? t("dash.title") : t("nav.jobs")}</a>`
      })}

      <div class="job-grid">
        <div class="job-main">
          <div class="card">
            <div class="card-head">
              <h3>${t("job.milestones")}</h3>
              <p class="muted">${t("job.milestonesSub")}</p>
            </div>
            <div class="ms-list">
              ${job.milestones.map(
                (m, i) => html`<div class="ms">
                  <div class="ms__rail"><span class="ms__dot ${m.status}"></span>${i < job.milestones.length - 1 ? html`<span class="ms__line"></span>` : ""}</div>
                  <div class="ms__body">
                    <div class="ms__top">
                      <div>
                        <strong>${L(m.title)}</strong>
                        <div class="muted">${t("common.deadline")} ${date(m.dueAt)} · ${t("job.hoursLogged", { n: num(m.hours) })}</div>
                      </div>
                      <div class="ms__right">
                        <span class="ms__amount">${money(m.amount)}</span>
                        ${badge(t("status." + m.status), MS_TONE[m.status] || "slate")}
                      </div>
                    </div>
                    ${m.scope && L(m.scope) ? html`<p class="ms__scope">${L(m.scope)}</p>` : ""}
                    <div class="ms__actions">
                      ${isClient && m.status === "in_review"
                        ? html`${btn(t("job.approve"), { variant: "primary", size: "sm", attrs: `data-approve="${m.id}"` })}
                            ${btn(t("job.revision"), { variant: "ghost", size: "sm", attrs: `data-revision="${m.id}"` })}`
                        : ""}
                      ${isClient && m.status === "approved"
                        ? btn(t("job.release"), { variant: "primary", size: "sm", attrs: `data-release="${m.id}"` })
                        : ""}
                      ${m.status === "paid" ? html`<span class="ms__paid">${icon("check-circle")} ${t("status.paid")}</span>` : ""}
                    </div>
                  </div>
                </div>`
              )}
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <h3>${t("job.hours")}</h3>
              <p class="muted">${t("job.hoursSub")}</p>
            </div>
            <div class="hours-bar">
              <span class="muted">${t("job.hoursLogged", { n: num(totalHours) })}</span>
              ${isClient && pendingHours.length
                ? btn(t("job.approveSelected"), { variant: "primary", size: "sm", attrs: 'id="approve-hours"', disabled: true })
                : ""}
              ${role === "lab" ? btn(t("job.logTime"), { variant: "ghost", size: "sm", iconName: "plus", attrs: 'id="log-hours"' }) : ""}
            </div>
            <div class="table-wrap">
              <table class="table">
                <thead><tr>
                  ${isClient ? html`<th class="col-check"><input type="checkbox" id="check-all" /></th>` : ""}
                  <th>${t("common.today")}</th><th>${t("job.hours")}</th><th>${t("common.status")}</th><th></th>
                </tr></thead>
                <tbody>
                  ${job.logs.map(
                    (l) => html`<tr class="${l.status === "disputed" ? "is-disputed" : ""}">
                      ${isClient ? html`<td class="col-check">${l.status === "pending"
                        ? html`<input type="checkbox" class="log-check" data-log="${l.id}" />`
                        : ""}</td>` : ""}
                      <td>
                        <div class="who-name">${L(l.task)}</div>
                        <div class="who-sub">${date(l.date)}${l.note ? " · " + l.note : ""}</div>
                      </td>
                      <td class="num">${num(l.hours)}</td>
                      <td>${badge(t("status." + l.status), LOG_TONE[l.status] || "slate")}</td>
                      <td class="row-actions">
                        ${isClient && l.status === "pending"
                          ? btn(t("job.disputeTitle"), { variant: "ghost", size: "sm", attrs: `data-dispute="${l.id}"` })
                          : ""}
                      </td>
                    </tr>`
                  )}
                </tbody>
              </table>
            </div>
            <p class="note">${icon("info")} ${t("job.autoNote")}</p>
          </div>

          <div class="job-pair">
            <div class="card">
              <div class="card-head"><h3>${t("job.report")}</h3><p class="muted">${t("job.reportSub")}</p></div>
              ${job.report
                ? html`<div class="pad">
                    <div class="rep-row">
                      <span class="rep-row__ic">${icon("file-text")}</span>
                      <div class="rep-row__body">
                        <strong>${L(job.report.title)}</strong>
                        <span class="muted">${t("rep.version", { n: num(job.report.version) })} · ${date(job.report.issuedAt)}</span>
                      </div>
                      ${badge(t(job.report.status === "draft" ? "status.draft" : "status.delivered"), job.report.status === "draft" ? "amber" : "green")}
                    </div>
                    <p class="rep-summary">${L(job.report.summary)}</p>
                    <div class="chips">${(job.report.files || []).map((f) => html`<span class="chip">${icon("download")} ${f.name}</span>`)}</div>
                    <a class="btn btn--ghost btn--sm" href="${path("reports", { lang })}">${t("rep.view")}</a>
                  </div>`
                : html`<div class="pad">${emptyState({ iconName: "file-text", title: t("job.noReport"), text: t("job.noReportSub") })}</div>`}
            </div>

            <div class="card">
              <div class="card-head"><h3>${t("job.invoice")}</h3><p class="muted">${t("job.invoiceSub")}</p></div>
              ${job.invoice
                ? html`<div class="pad">
                    <div class="inv-row"><span>${job.invoice.number}</span>${badge(t("status." + job.invoice.status), job.invoice.status === "paid" ? "green" : "amber")}</div>
                    <ul class="inv-lines">
                      ${job.invoice.items.map((it) => html`<li><span>${L(it.label)}</span><b>${money(it.amount)}</b></li>`)}
                    </ul>
                    <div class="inv-totals">
                      <div><span>${t("common.subtotal")}</span><b>${money(job.invoice.subtotal)}</b></div>
                      <div><span>${t("common.vat")} (${num(job.invoice.vatRate)}%)</span><b>${money(job.invoice.tax)}</b></div>
                      <div class="inv-totals__grand"><span>${t("common.total")}</span><b>${money(job.invoice.total)}</b></div>
                    </div>
                    ${isClient && job.invoice.status !== "paid"
                      ? btn(t("job.pay"), { variant: "primary", attrs: `data-pay="${job.invoice.id}"` })
                      : ""}
                  </div>`
                : html`<div class="pad">${emptyState({ iconName: "wallet", title: t("job.noInvoice"), text: t("job.noInvoiceSub") })}</div>`}
            </div>
          </div>
        </div>

        <aside class="job-aside">
          <div class="card pad">
            <h3 class="card-title">${t("common.details")}</h3>
            <dl class="review review--tight">
              <div><dt>${t("job.lab")}</dt><dd>${L(job.lab.name)}</dd></div>
              <div><dt>${t("job.client")}</dt><dd>${L(job.client.name)}</dd></div>
              <div><dt>${t("job.value")}</dt><dd>${money(job.value)}</dd></div>
              <div><dt>${t("common.deadline")}</dt><dd>${date(job.dueAt)}</dd></div>
            </dl>
            <div class="progress"><span style="width:${job.progress}%"></span></div>
            <p class="muted center">${t("dash.progress")} ${num(job.progress)}%</p>
          </div>
          <div class="card">
            <div class="card-head"><h3>${t("job.activity")}</h3></div>
            <ul class="feed">
              ${job.activity.map(
                (a) => html`<li class="feed__item"><span class="feed__dot"></span>
                  <div><p>${L(a.text)}</p><time>${date(a.createdAt)}</time></div></li>`
              )}
            </ul>
          </div>
        </aside>
      </div>
    </div>`,

    mount(root) {
      const reload = () => ctx.rerender();

      root.querySelectorAll("[data-approve]").forEach((b) =>
        b.addEventListener("click", () => {
          const id = b.getAttribute("data-approve");
          const m = job.milestones.find((x) => x.id === id);
          openModal({
            title: t("job.approveTitle"),
            body: `<p class="modal__text">${t("job.approveBody", { title: L(m.title) })}</p>`,
            actions: [
              { label: t("common.cancel"), variant: "ghost" },
              { label: t("job.approve"), variant: "primary", onClick: async () => {
                  await api.approveMilestone(id);
                  toast(t("job.approved"));
                  reload();
                } }
            ]
          });
        })
      );

      root.querySelectorAll("[data-release]").forEach((b) =>
        b.addEventListener("click", () => {
          const id = b.getAttribute("data-release");
          const m = job.milestones.find((x) => x.id === id);
          openModal({
            title: t("job.releaseTitle"),
            body: `<p class="modal__text">${t("job.releaseBody", { amount: money(m.amount) })}</p>`,
            actions: [
              { label: t("common.cancel"), variant: "ghost" },
              { label: t("job.release"), variant: "primary", onClick: async () => {
                  await api.releaseMilestone(id);
                  toast(t("job.released"));
                  reload();
                } }
            ]
          });
        })
      );

      root.querySelectorAll("[data-revision]").forEach((b) =>
        b.addEventListener("click", () => {
          const id = b.getAttribute("data-revision");
          openModal({
            title: t("job.revisionTitle"),
            body: `<p class="modal__text">${t("job.revisionBody")}</p>
              <textarea class="textarea" id="rev-note" rows="3" placeholder="${t("job.revisionPh")}"></textarea>`,
            actions: [
              { label: t("common.cancel"), variant: "ghost" },
              { label: t("job.revision"), variant: "primary", onClick: async () => {
                  const note = document.getElementById("rev-note").value;
                  await api.requestRevision(id, note);
                  toast(t("job.revisionSent"));
                  reload();
                } }
            ]
          });
        })
      );

      const checks = [...root.querySelectorAll(".log-check")];
      const approveBtn = root.querySelector("#approve-hours");
      const all = root.querySelector("#check-all");
      const sync = () => {
        const picked = checks.filter((c) => c.checked);
        if (approveBtn) {
          approveBtn.disabled = picked.length === 0;
          approveBtn.querySelector(".btn-label").textContent = picked.length
            ? `${t("job.approveSelected")} (${num(picked.length)})`
            : t("job.approveSelected");
        }
      };
      checks.forEach((c) => c.addEventListener("change", sync));
      if (all) all.addEventListener("change", () => { checks.forEach((c) => (c.checked = all.checked)); sync(); });
      if (approveBtn) approveBtn.addEventListener("click", async () => {
        const ids = checks.filter((c) => c.checked).map((c) => c.getAttribute("data-log"));
        await api.approveHours(ids);
        toast(t("job.hoursApproved", { n: num(ids.length) }));
        reload();
      });

      root.querySelectorAll("[data-dispute]").forEach((b) =>
        b.addEventListener("click", () => {
          const id = b.getAttribute("data-dispute");
          openModal({
            title: t("job.disputeTitle"),
            body: `<p class="modal__text">${t("job.disputeBody")}</p>
              <textarea class="textarea" id="dispute-note" rows="3" placeholder="${t("job.disputePh")}"></textarea>`,
            actions: [
              { label: t("common.cancel"), variant: "ghost" },
              { label: t("common.send"), variant: "primary", onClick: async () => {
                  const note = document.getElementById("dispute-note").value;
                  await api.disputeHours(id, note);
                  toast(t("job.disputed"));
                  reload();
                } }
            ]
          });
        })
      );

      root.querySelectorAll("[data-pay]").forEach((b) =>
        b.addEventListener("click", async () => {
          await api.payInvoice(b.getAttribute("data-pay"));
          toast(t("status.paid"));
          reload();
        })
      );

      const submit = root.querySelector("[data-submit]");
      if (submit) submit.addEventListener("click", () => {
        location.hash = path("submit", { lang, id: job.id });
      });

      const logBtn = root.querySelector("#log-hours");
      if (logBtn) logBtn.addEventListener("click", () => {
        openModal({
          title: t("job.logTime"),
          body: `<div class="form-row">
              <label class="field"><span class="label">${t("common.today")}</span><input class="input" id="log-date" type="date" value="${new Date().toISOString().slice(0, 10)}" /></label>
              <label class="field"><span class="label">${t("job.hours")}</span><input class="input" id="log-hours-in" type="number" min="0.5" step="0.5" value="2" /></label>
            </div>
            <label class="field"><span class="label">${t("nreq.desc")}</span><input class="input" id="log-task" placeholder="${t("nreq.descPh")}" /></label>`,
          actions: [
            { label: t("common.cancel"), variant: "ghost" },
            { label: t("common.save"), variant: "primary", onClick: async () => {
                await api.logTime({
                  jobId: job.id,
                  date: document.getElementById("log-date").value,
                  hours: Number(document.getElementById("log-hours-in").value),
                  task: document.getElementById("log-task").value
                });
                toast(t("toast.saved"));
                reload();
              } }
          ]
        });
      });
    }
  };
}
