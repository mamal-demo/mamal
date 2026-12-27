/* Screen 9 — profile and settings */
import { t, L, num, date } from "../i18n.js";
import { html, icon, btn, badge, avatar, pageHead, toast, openModal } from "../ui.js";
import { path } from "../router.js";
import { store } from "../store.js";
import * as api from "../api.js";

export async function render(ctx) {
  const { lang } = ctx;
  const { user } = await api.getProfile();

  return {
    title: `${t("prof.title")} · ${t("app.name")}`,
    node: html`<div class="container page">
      ${pageHead({ title: t("prof.title"), sub: t("prof.sub") })}
      <div class="prof-grid">
        <div class="card pad">
          <div class="prof-head">
            ${avatar(L(user.name), { size: "lg" })}
            <div>
              <h3>${L(user.name)}</h3>
              <p class="muted">${L(user.org)}</p>
            </div>
            ${badge(t("role." + user.role), "brand")}
          </div>
          <div class="form-row">
            <label class="field"><span class="label">${t("prof.name")}</span><input class="input" id="p-name" value="${L(user.name)}" /></label>
            <label class="field"><span class="label">${t("prof.phone")}</span><input class="input" id="p-phone" value="${user.phone || ""}" /></label>
          </div>
          <label class="field"><span class="label">${t("prof.email")}</span><input class="input" value="${user.email}" disabled /></label>
          <div class="form-row">
            <label class="field"><span class="label">${t("prof.org")}</span><input class="input" id="p-org" value="${L(user.org)}" /></label>
            <label class="field"><span class="label">${t("prof.city")}</span><input class="input" id="p-city" value="${L(user.city)}" /></label>
          </div>
          <label class="field"><span class="label">${t("prof.about")}</span><textarea class="textarea" id="p-about" rows="3">${L(user.about)}</textarea></label>
          <div class="form-actions">${btn(t("prof.save"), { variant: "primary", attrs: 'id="save-profile"' })}</div>
        </div>

        <aside class="prof-aside">
          <div class="card pad">
            <h3 class="card-title">${t("prof.account")}</h3>
            <dl class="review review--tight">
              <div><dt>${t("prof.role")}</dt><dd>${t("role." + user.role)}</dd></div>
              <div><dt>${t("prof.joined")}</dt><dd>${date(user.joined)}</dd></div>
              ${user.rating ? html`<div><dt>${t("dash.profile") || ""}${t("rd.rating", { n: num(user.reviews) })}</dt><dd>${icon("star")} ${num(user.rating)}</dd></div>` : ""}
            </dl>
            ${btn(t("prof.signOut"), { variant: "ghost", block: true, attrs: 'id="sign-out"' })}
          </div>

          <div class="card pad">
            <h3 class="card-title">${t("prof.notifications")}</h3>
            <label class="check"><input type="checkbox" checked /> ${t("prof.notifBids")}</label>
            <label class="check"><input type="checkbox" checked /> ${t("prof.notifMs")}</label>
            <label class="check"><input type="checkbox" checked /> ${t("prof.notifRep")}</label>
          </div>

          <div class="card pad danger">
            <h3 class="card-title">${t("prof.danger")}</h3>
            <p class="muted">${t("prof.dangerSub")}</p>
            ${btn(t("prof.delete"), { variant: "ghost", block: true, attrs: 'id="delete-account"' })}
          </div>
        </aside>
      </div>
    </div>`,

    mount(root) {
      const save = root.querySelector("#save-profile");
      if (save) save.addEventListener("click", async () => {
        save.disabled = true;
        const val = (id) => root.querySelector(id).value;
        const res = await api.saveProfile({
          name: val("#p-name"), phone: val("#p-phone"), org: val("#p-org"),
          city: val("#p-city"), about: val("#p-about")
        });
        store.set({ user: { ...store.get().user, ...res.user } });
        toast(t("prof.saved"));
        ctx.rerender();
      });

      const out = root.querySelector("#sign-out");
      if (out) out.addEventListener("click", async () => {
        await api.signOut();
        store.set({ user: null });
        toast(t("prof.signedOut"));
        location.hash = path("home", { lang });
      });

      const del = root.querySelector("#delete-account");
      if (del) del.addEventListener("click", () => {
        openModal({
          title: t("prof.deleteTitle"),
          body: `<p class="modal__text">${t("prof.deleteBody")}</p>`,
          actions: [{ label: t("common.close"), variant: "ghost" }]
        });
      });
    }
  };
}
