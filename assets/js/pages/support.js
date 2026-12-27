/* Screen 8 — support tickets */
import { t, L, num, date } from "../i18n.js";
import { html, icon, btn, badge, pageHead, emptyState, openModal, toast, avatar } from "../ui.js";
import * as api from "../api.js";

const TONE = { open: "amber", waiting: "blue", closed: "slate" };

export async function render(ctx) {
  const { lang } = ctx;
  const rows = await api.listTickets();
  const selectedId = ctx.route.id || (rows[0] && rows[0].id);
  const detail = selectedId ? (await api.getTicket(selectedId)).ticket : null;

  return {
    title: `${t("sup.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({
        title: t("sup.title"),
        sub: t("sup.sub"),
        actions: btn(t("sup.new"), { variant: "primary", iconName: "plus", attrs: 'id="new-ticket"' })
      })}

      <div class="sup-grid">
        <div class="card sup-list">
          ${rows.length
            ? rows.map(
                (k) => html`<a class="sup-item ${k.id === selectedId ? "is-on" : ""}" href="#/${lang}/support/${k.id}">
                  <div class="sup-item__top">
                    <strong>${L(k.subject)}</strong>
                    ${badge(t("status." + k.status), TONE[k.status] || "slate")}
                  </div>
                  <div class="sup-item__meta">
                    <span>${t("sup.cat." + k.category)}</span>
                    <span>·</span>
                    <span>${t("sup.lastUpdate", { date: date(k.updatedAt) })}</span>
                  </div>
                </a>`
              )
            : html`<div class="pad">${emptyState({ iconName: "ticket", title: t("sup.empty"), text: t("sup.emptySub") })}</div>`}
        </div>

        <div class="card sup-thread">
          ${detail
            ? html`<div class="sup-thread__head">
                <div>
                  <h3>${L(detail.subject)}</h3>
                  <p class="muted">${t("sup.cat." + detail.category)} · ${t("sup.priority")}: ${t("sup.pri." + detail.priority)}</p>
                </div>
                <div class="sup-thread__actions">
                  ${badge(t("status." + detail.status), TONE[detail.status] || "slate")}
                  ${detail.status !== "closed" ? btn(t("sup.closeTicket"), { variant: "ghost", size: "sm", attrs: 'id="close-ticket"' }) : ""}
                </div>
              </div>
              <div class="sup-thread__body">
                ${detail.messages.map(
                  (m) => html`<div class="msg ${m.author === ctx.state.user?.id ? "msg--me" : ""}">
                    ${avatar(L(m.authorCard?.name || t("sup.support")), { size: "sm" })}
                    <div class="msg__bubble">
                      <div class="msg__who">${L(m.authorCard?.name || t("sup.support"))} <time>${date(m.createdAt)}</time></div>
                      <p>${L(m.body)}</p>
                    </div>
                  </div>`
                )}
              </div>
              <div class="sup-thread__reply">
                <textarea class="textarea" id="reply-body" rows="2" placeholder="${t("sup.replyPh")}"></textarea>
                ${btn(t("sup.reply"), { variant: "primary", iconName: "send", attrs: 'id="send-reply"' })}
              </div>`
            : html`<div class="pad">${emptyState({ iconName: "ticket", title: t("sup.select"), text: t("sup.selectSub") })}</div>`}
        </div>
      </div>
    </div>`,

    mount(root) {
      const newBtn = root.querySelector("#new-ticket");
      if (newBtn) newBtn.addEventListener("click", () => {
        openModal({
          title: t("sup.new"),
          body: `<label class="field"><span class="label">${t("sup.subject")}</span><input class="input" id="tk-subject" /></label>
            <div class="form-row">
              <label class="field"><span class="label">${t("sup.category")}</span>
                <select class="select" id="tk-cat">
                  <option value="billing">${t("sup.cat.billing")}</option>
                  <option value="job">${t("sup.cat.job")}</option>
                  <option value="technical">${t("sup.cat.technical")}</option>
                  <option value="general">${t("sup.cat.general")}</option>
                </select>
              </label>
              <label class="field"><span class="label">${t("sup.priority")}</span>
                <select class="select" id="tk-pri">
                  <option value="normal">${t("sup.pri.normal")}</option>
                  <option value="high">${t("sup.pri.high")}</option>
                  <option value="low">${t("sup.pri.low")}</option>
                </select>
              </label>
            </div>
            <label class="field"><span class="label">${t("sup.message")}</span><textarea class="textarea" id="tk-msg" rows="4"></textarea></label>`,
          actions: [
            { label: t("common.cancel"), variant: "ghost" },
            { label: t("sup.new"), variant: "primary", onClick: async () => {
                const subject = document.getElementById("tk-subject").value;
                if (!subject.trim()) return true;
                const { ticket } = await api.createTicket({
                  subject,
                  category: document.getElementById("tk-cat").value,
                  priority: document.getElementById("tk-pri").value,
                  message: document.getElementById("tk-msg").value
                });
                toast(t("sup.opened"));
                location.hash = `#/${lang}/support/${ticket.id}`;
              } }
          ]
        });
      });

      const reply = root.querySelector("#send-reply");
      if (reply) reply.addEventListener("click", async () => {
        const body = root.querySelector("#reply-body").value;
        if (!body.trim()) return;
        await api.replyTicket(detail.id, body);
        toast(t("sup.replied"));
        ctx.rerender();
      });

      const close = root.querySelector("#close-ticket");
      if (close) close.addEventListener("click", async () => {
        await api.closeTicket(detail.id);
        toast(t("sup.closed"));
        ctx.rerender();
      });
    }
  };
}
