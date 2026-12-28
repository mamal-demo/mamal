/* ============================================================
   معمل — app shell and router.
   Screens are hash routes: #/{lang}/{screen}/{id}
   ============================================================ */
import { t, setLang } from "./i18n.js";
import { html, toHTML, btn, emptyState, toast } from "./ui.js";
import { parseRoute, onChange, scrollTop, path } from "./router.js";
import { store } from "./store.js";
import { renderHeader, renderFooter, bindShell } from "./shell.js";
import * as api from "./api.js";

import * as home from "./pages/home.js";
import * as dashboard from "./pages/dashboard.js";
import * as newRequest from "./pages/new-request.js";
import * as requests from "./pages/requests.js";
import * as requestDetail from "./pages/request-detail.js";
import * as jobDetail from "./pages/job-detail.js";
import * as reports from "./pages/reports.js";
import * as support from "./pages/support.js";
import * as profile from "./pages/profile.js";
import * as lab from "./pages/lab.js";
import * as feed from "./pages/feed.js";
import * as bids from "./pages/bids.js";
import * as jobs from "./pages/jobs.js";
import * as submit from "./pages/submit.js";
import * as earnings from "./pages/earnings.js";
import * as admin from "./pages/admin.js";

const SCREENS = {
  home, dashboard, "new-request": newRequest, requests,
  request: requestDetail, job: jobDetail, reports, support, profile,
  lab, feed, bids, jobs, submit, earnings, admin
};

const INSTANT = new Set(["home"]);

const notFound = {
  render: () =>
    Promise.resolve({
      title: t("app.docTitle"),
      node: html`<div class="container page">
        <div class="empty-wrap">
          ${emptyState({
            iconName: "alert",
            title: t("err.notFound"),
            text: t("err.notFoundSub"),
            action: btn(t("nav.home"), { variant: "primary", attrs: `onclick="location.hash='${path("home", { lang: store.get().lang || "ar" })}'"` })
          })}
        </div>
      </div>`
    })
};

async function paint() {
  const route = parseRoute();
  const state = store.get();
  const lang = route.lang || state.lang || "ar";
  if (lang !== state.lang) store.set({ lang });
  setLang(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

  const app = document.getElementById("app");
  app.innerHTML = toHTML(html`
    ${renderHeader(store.get(), route)}
    <main class="app__main" id="view"></main>
    ${renderFooter(store.get(), route)}
  `);
  bindShell(app, store.get(), paint);

  const view = app.querySelector("#view");
  const screen = SCREENS[route.name] || notFound;
  if (!INSTANT.has(route.name)) view.innerHTML = toHTML(html`<div class="container page"><div class="skel-page"></div></div>`);

  const ctx = {
    route,
    lang,
    state: store.get(),
    rerender: paint,
    go: (name, opts = {}) => { location.hash = path(name, { lang, ...opts }); },
    toast: (msg, kind) => toast(msg, kind)
  };

  try {
    const result = await screen.render(ctx);
    document.title = result.title || t("app.docTitle");
    view.innerHTML = toHTML(result.node);
    if (result.mount) result.mount(view);
    scrollTop();
  } catch (err) {
    console.error(err);
    view.innerHTML = toHTML(html`<div class="container page">
      <div class="empty-wrap">${emptyState({
        iconName: "alert",
        title: t("auth.err.generic"),
        text: String(err && err.message ? err.message : err),
        action: btn(t("common.retry"), { variant: "primary", attrs: `onclick="location.reload()"` })
      })}</div>
    </div>`);
  }
}

async function boot() {
  if (!location.hash) location.hash = path("home", { lang: store.get().lang || "ar" });
  try {
    const { user, backend } = await api.me();
    if (backend) store.set({ backend });
    if (user && !store.get().user) store.set({ user, role: user.role });
  } catch { /* the role switch still works without a session */ }
  onChange(paint);
  await paint();
}

boot();
