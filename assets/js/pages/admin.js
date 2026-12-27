/* Screen 16 — admin overview */
import { t, L, num, money, date } from "../i18n.js";
import { html, icon, btn, badge, pageHead, kpi, emptyState, toast } from "../ui.js";
import * as api from "../api.js";

const TONE = { open: "amber", waiting: "blue", closed: "slate" };
const PRIO = { high: "red", normal: "blue", low: "slate" };

let tab = "users";
let q = "";

export async function render(ctx) {
  const [overview, users, requests, tickets, settings] = await Promise.all([
    api.adminOverview(), api.adminUsers(), api.adminRequests(), api.adminTickets(), api.adminSettings()
  ]);
  const s = overview.stats;
  const ql = q.trim().toLowerCase();
  const m = (v) => !ql || String(v || "").toLowerCase().includes(ql);
  const uRows = users.filter((u) => m(L(u.name)) || m(u.email));
  const rRows = requests.filter((r) => m(L(r.title)) || m(L(r.client?.name)));
  const tRows = tickets.filter((k) => m(L(k.subject)) || m(L(k.assignee)));

  const tabBtn = (id, label, n) => html`<button data-tab="${id}" class="${tab === id ? "is-active" : ""}">${label} <span class="tab-count">${num(n)}</span></button>`;

  const body =
    tab === "users"
      ? uRows.map((u) => html`<tr data-s="${(L(u.name) + " " + u.email).toLowerCase()}">
          <td><div class="who-name">${L(u.name)}</div><div class="who-sub">${u.email}</div></td>
          <td>${badge(t("role." + u.role), u.role === "lab" ? "violet" : u.role === "admin" ? "slate" : "blue")}</td>
          <td>${u.status === "active" ? badge(t("adm.active"), "green") : badge(t("adm.suspended"), "red")}</td>
          <td class="muted">${date(u.joined)}</td>
          <td class="num">${num(u.jobs)}</td>
          <td class="row-actions">${btn(u.status === "active" ? t("adm.suspend") : t("adm.activate"), {
            variant: "ghost", size: "sm", attrs: `data-user="${u.id}" data-next="${u.status === "active" ? "suspended" : "active"}"`
          })}</td>
        </tr>`)
      : tab === "requests"
      ? rRows.map((r) => html`<tr data-s="${(L(r.title) + " " + L(r.client?.name)).toLowerCase()}">
          <td><div class="who-name">${L(r.title)}</div><div class="who-sub">${L(r.client?.org)}</div></td>
          <td>${L(r.client?.name)}</td>
          <td class="num">${money(r.budgetMin)} – ${money(r.budgetMax)}</td>
          <td>${badge(t("reqs.openBids", { n: num(r.bidsCount) }), r.bidsCount ? "brand" : "slate")}</td>
          <td>${badge(t("status." + r.status), r.status === "open" ? "amber" : "green")}</td>
        </tr>`)
      : tRows.map((k) => html`<tr data-s="${(L(k.subject) + " " + L(k.assignee)).toLowerCase()}">
          <td><div class="who-name">${L(k.subject)}</div><div class="who-sub">${k.id.toUpperCase()}</div></td>
          <td>${badge(t("sup.pri." + k.priority), PRIO[k.priority] || "slate")}</td>
          <td>${badge(t("status." + k.status), TONE[k.status] || "slate")}</td>
          <td class="muted">${date(k.updatedAt)}</td>
          <td class="row-actions">${k.status !== "closed" ? btn(t("adm.closeTicket"), { variant: "ghost", size: "sm", attrs: `data-ticket="${k.id}"` }) : html`<span class="muted">—</span>`}</td>
        </tr>`);

  const head = tab === "users"
    ? [t("adm.colName"), t("adm.colRole"), t("adm.colStatus"), t("adm.colJoined"), t("adm.colJobs"), ""]
    : tab === "requests"
    ? [t("adm.colRequest"), t("adm.colClient"), t("adm.colBudget"), t("adm.colBids"), t("adm.colStatus")]
    : [t("adm.colSubject"), t("adm.colPriority"), t("adm.colStatus"), t("adm.colUpdated"), ""];

  return {
    title: `${t("adm.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({ title: t("adm.title"), sub: t("adm.sub") })}

      <div class="kpi-row">
        ${kpi({ label: t("adm.users"), value: num(s.users), note: t("adm.labs") + ": " + num(s.labs), iconName: "users", tone: "blue" })}
        ${kpi({ label: t("adm.jobs"), value: num(s.jobs), note: t("adm.openRequests") + ": " + num(s.openRequests), iconName: "briefcase" })}
        ${kpi({ label: t("adm.gmv"), value: money(s.gmv), note: t("adm.revenue") + ": " + money(s.revenue), iconName: "chart", tone: "green" })}
        ${kpi({ label: t("adm.tickets"), value: num(s.tickets), iconName: "ticket", tone: "amber" })}
      </div>

      <div class="card">
        <div class="card-head">
          <h3>${t("adm.title")}</h3>
          <div class="segmented" id="adm-tabs">
            ${tabBtn("users", t("adm.tabUsers"), users.length)}
            ${tabBtn("requests", t("adm.tabRequests"), requests.length)}
            ${tabBtn("tickets", t("adm.tabTickets"), tickets.length)}
          </div>
        </div>
        <div class="admin-toolbar">
          <div class="search">
            ${icon("search")}
            <input class="input" id="adm-search" placeholder="${t("adm.search")}" value="${q}" />
          </div>
          <span class="admin-count">${t("adm.showing", { n: num(body.length), total: num(tab === "users" ? users.length : tab === "requests" ? requests.length : tickets.length) })}</span>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr>${head.map((h) => html`<th>${h}</th>`)}</tr></thead>
            <tbody>${body.length ? body : html`<tr><td colspan="6">${emptyState({ iconName: "search", title: t("common.empty"), text: t("adm.search") })}</td></tr>`}</tbody>
          </table>
        </div>
      </div>

      <div class="card admin-settings">
        <div class="card-head">
          <h3>${t("adm.settings")}</h3>
          <p class="muted">${t("adm.settingsSub")}</p>
        </div>
        <div class="admin-grid">
          <div class="field">
            <label class="label" for="set-commission">${t("adm.commission")}</label>
            <div class="input-group">
              <input class="input" id="set-commission" type="number" min="0" max="40" step="0.5" value="${settings.commission}" />
              <span class="input-suffix">%</span>
            </div>
            <p class="hint" id="commission-hint">${t("adm.commissionHint", { n: num(settings.commission) })}</p>
          </div>
          <div class="field">
            <label class="label" for="set-vat">${t("adm.vat")}</label>
            <div class="input-group">
              <input class="input" id="set-vat" type="number" min="0" max="30" step="1" value="${settings.vat}" />
              <span class="input-suffix">%</span>
            </div>
            <p class="hint">${t("adm.vatHint")}</p>
          </div>
          <div class="field">
            <label class="label" for="set-auto">${t("adm.autoApprove")}</label>
            <div class="input-group">
              <input class="input" id="set-auto" type="number" min="1" max="30" step="1" value="${settings.autoApproveDays || 7}" />
              <span class="input-suffix">${t("common.days", { n: "" })}</span>
            </div>
            <p class="hint">${t("adm.autoApproveHint")}</p>
          </div>
          <div class="field">
            <span class="label">${t("adm.specialties")}</span>
            <div class="lang-chips">
              ${(settings.specialties || []).map((c) => html`<span class="chip chip--strong">${t("cat." + c)}</span>`)}
            </div>
            <p class="hint">${t("adm.specialtiesHint")}</p>
          </div>
          <div class="field">
            <span class="label">${t("adm.payout")}</span>
            <div class="set-value">${L(settings.payoutCycle)}</div>
            <p class="hint">${t("adm.payoutHint")}</p>
          </div>
          <div class="field set-action">
            ${btn(t("adm.save"), { variant: "primary", attrs: 'id="adm-save"' })}
          </div>
        </div>
      </div>
    </div>`,

    mount(root) {
      root.querySelectorAll("[data-tab]").forEach((b) =>
        b.addEventListener("click", () => { tab = b.getAttribute("data-tab"); q = ""; ctx.rerender(); })
      );

      const search = root.querySelector("#adm-search");
      if (search) search.addEventListener("input", () => {
        const val = search.value.toLowerCase();
        let shown = 0;
        const all = root.querySelectorAll("tbody tr[data-s]");
        all.forEach((tr) => {
          const on = !val || tr.getAttribute("data-s").includes(val);
          tr.hidden = !on;
          if (on) shown += 1;
        });
        const count = root.querySelector(".admin-count");
        if (count) count.textContent = t("adm.showing", { n: num(shown), total: num(all.length) });
        q = search.value;
      });

      root.querySelectorAll("[data-user]").forEach((b) =>
        b.addEventListener("click", async () => {
          const next = b.getAttribute("data-next");
          await api.adminSetUserStatus(b.getAttribute("data-user"), next);
          toast(next === "suspended" ? t("adm.suspendedToast") : t("adm.activatedToast"));
          ctx.rerender();
        })
      );

      root.querySelectorAll("[data-ticket]").forEach((b) =>
        b.addEventListener("click", async () => {
          await api.adminCloseTicket(b.getAttribute("data-ticket"));
          toast(t("adm.closedToast"));
          ctx.rerender();
        })
      );

      const com = root.querySelector("#set-commission");
      if (com) com.addEventListener("input", () => {
        const hint = root.querySelector("#commission-hint");
        if (hint) hint.textContent = t("adm.commissionHint", { n: num(com.value) });
      });

      const save = root.querySelector("#adm-save");
      if (save) save.addEventListener("click", async () => {
        await api.adminSaveSettings({
          commission: Number(root.querySelector("#set-commission").value),
          vat: Number(root.querySelector("#set-vat").value),
          autoApproveDays: Number(root.querySelector("#set-auto").value),
          specialties: settings.specialties,
          payoutCycle: settings.payoutCycle
        });
        toast(t("adm.saved"));
        ctx.rerender();
      });
    }
  };
}
