/* ============================================================
   معمل — header, role-aware nav, footer.
   ============================================================ */
import { t } from "./i18n.js";
import { html, icon, avatar, btn } from "./ui.js";
import { go, parseRoute, path } from "./router.js";
import { store } from "./store.js";

export const NAV = {
  client: [
    ["dashboard", "nav.dashboard", "layout"],
    ["requests", "nav.requests", "layers"],
    ["new-request", "nav.new", "plus"],
    ["reports", "nav.reports", "file-text"],
    ["support", "nav.support", "ticket"]
  ],
  lab: [
    ["lab", "nav.lab", "layout"],
    ["feed", "nav.feed", "search"],
    ["bids", "nav.bids", "send"],
    ["jobs", "nav.jobs", "briefcase"],
    ["earnings", "nav.earnings", "wallet"]
  ],
  admin: [["admin", "nav.admin", "grid"]]
};

export const HOME_FOR_ROLE = { client: "dashboard", lab: "lab", admin: "admin" };

const LANDING = new Set(["home"]);

export function renderHeader(state, route) {
  const role = state.role || "client";
  const lang = route.lang || state.lang || "ar";
  const nav = NAV[role] || NAV.client;
  const user = state.user;

  return html`<header class="hdr">
    <div class="hdr__in">
      <a class="brand" href="${path("home", { lang })}">
        <span class="brand__mark">${icon("layers")}</span>
        <span class="brand__text">
          <span class="brand__name">${t("app.name")}</span>
          <span class="brand__tag">${t("app.tag")}</span>
        </span>
      </a>

      ${!LANDING.has(route.name)
        ? html`<nav class="hdr__nav">
            ${nav.map(([name, key, ic]) => html`<a class="hdr__link ${route.name === name ? "is-on" : ""}" href="${path(name, { lang })}">
              ${icon(ic)}<span>${t(key)}</span>
            </a>`)}
          </nav>`
        : html`<nav class="hdr__nav">
            <a class="hdr__link" href="${path("home", { lang })}">${t("nav.home")}</a>
            <a class="hdr__link" href="${path("feed", { lang })}">${t("home.tests")}</a>
          </nav>`}

      <div class="hdr__end">
        <div class="langtog">
          <a class="${lang === "ar" ? "is-on" : ""}" href="${path(route.name, { lang: "ar", id: route.id })}">ع</a>
          <a class="${lang === "en" ? "is-on" : ""}" href="${path(route.name, { lang: "en", id: route.id })}">EN</a>
        </div>

        <label class="rolesel">
          <span>${t("role.switch")}</span>
          <select id="role-switch" aria-label="${t("role.switch")}">
            ${["client", "lab", "admin"].map(
              (r) => html`<option value="${r}" ${r === role ? "selected" : ""}>${t("role." + r)}</option>`
            )}
          </select>
        </label>

        ${user
          ? html`<a class="userchip" href="${path("profile", { lang })}">
              ${avatar(user.name?.ar || "?", { size: "sm" })}
              <span class="userchip__name">${lang === "en" ? user.name?.en : user.name?.ar}</span>
            </a>`
          : btn(t("auth.signIn"), { variant: "primary", size: "sm", attrs: `data-auth="in"` })}
      </div>
    </div>
  </header>`;
}

export function renderFooter(state, route) {
  const lang = route.lang || state.lang || "ar";
  return html`<footer class="ftr">
    <div class="ftr__in">
      <div class="ftr__brand">
        <span class="brand__mark">${icon("layers")}</span>
        <div>
          <div class="ftr__name">${t("app.name")}</div>
          <div class="ftr__note">${t("app.tag")}</div>
        </div>
      </div>
      <div class="ftr__cols">
        <div>
          <h4>${t("footer.product")}</h4>
          <a href="${path("new-request", { lang })}">${t("footer.tests")}</a>
          <a href="${path("feed", { lang })}">${t("footer.labs")}</a>
          <a href="${path("home", { lang })}">${t("home.how")}</a>
        </div>
        <div>
          <h4>${t("footer.roles")}</h4>
          <a href="${path("dashboard", { lang })}">${t("role.client")}</a>
          <a href="${path("lab", { lang })}">${t("role.lab")}</a>
          <a href="${path("admin", { lang })}">${t("role.admin")}</a>
        </div>
        <div>
          <h4>${t("footer.support")}</h4>
          <a href="${path("support", { lang })}">${t("nav.support")}</a>
          <a href="${path("profile", { lang })}">${t("nav.profile")}</a>
        </div>
      </div>
    </div>
    <div class="ftr__bar">
      <span>© 2026 ${t("app.name")} — ${t("footer.rights")}</span>
      <span class="ftr__db">${state.backend === "odoo" ? "Odoo" : state.backend === "sqlite" ? "SQLite" : t("footer.db")} · ${t("footer.persist")}</span>
    </div>
  </footer>`;
}

export function bindShell(root, state, paint) {
  const sel = root.querySelector("#role-switch");
  if (sel) {
    sel.addEventListener("change", () => {
      const role = sel.value;
      store.set({ role, user: null });
      go(HOME_FOR_ROLE[role], { lang: parseRoute().lang || "ar" });
      paint();
    });
  }
  root.querySelectorAll("[data-auth]").forEach((b) =>
    b.addEventListener("click", () => {
      go("home", { lang: parseRoute().lang || "ar" });
      setTimeout(() => {
        const el = document.getElementById("auth-card");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 120);
    })
  );
}
