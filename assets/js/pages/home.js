/* ============================================================
   Screen 1 — Landing + sign in / sign up
   #/{lang}/home
   ============================================================ */
import { t, L, num, money } from "../i18n.js";
import { html, icon, btn, badge, avatar, toast, openModal } from "../ui.js";
import { path } from "../router.js";
import { store } from "../store.js";
import * as api from "../api.js";
import { HOME_FOR_ROLE } from "../shell.js";

const DEMO = [
  ["noura.hassan@cu.edu.eg", "role.client"],
  ["labs@nile-analytical.com", "role.lab"],
  ["admin@mamal.eg", "role.admin"]
];

function authCard({ lang, onDone }) {
  return html`<div class="authcard" id="auth-card">
    <div class="authcard__tabs segmented" id="auth-tabs">
      <button class="is-active" data-mode="in">${t("auth.signIn")}</button>
      <button data-mode="up">${t("auth.signUp")}</button>
    </div>
    <div class="authcard__body">
      <label class="field">
        <span class="label">${t("auth.email")}</span>
        <input class="input" id="auth-email" type="email" autocomplete="username" placeholder="you@university.edu.eg" />
      </label>
      <label class="field">
        <span class="label">${t("auth.password")}</span>
        <input class="input" id="auth-password" type="password" autocomplete="current-password" placeholder="••••••••" />
      </label>
      <div class="signup-only" hidden>
        <label class="field">
          <span class="label">${t("auth.name")}</span>
          <input class="input" id="auth-name" placeholder="${t("auth.name")}" />
        </label>
        <label class="field">
          <span class="label">${t("auth.org")}</span>
          <input class="input" id="auth-org" placeholder="${t("auth.org")}" />
        </label>
        <label class="field">
          <span class="label">${t("auth.as")}</span>
          <select class="select" id="auth-role">
            <option value="client">${t("auth.asClient")}</option>
            <option value="lab">${t("auth.asLab")}</option>
          </select>
        </label>
      </div>
      <p class="form-error" id="auth-error" hidden></p>
      ${btn(t("auth.signIn"), { variant: "primary", block: true, attrs: 'id="auth-submit"' })}
      <div class="authcard__demo">
        <div class="authcard__demo-head">${t("auth.demo")} <span>${t("auth.demoHint")}</span></div>
        ${DEMO.map(
          ([email, roleKey], i) => html`<button class="demo-row" data-demo="${email}" data-role="${i === 1 ? "lab" : i === 2 ? "admin" : "client"}">
            <span class="demo-row__mail">${email}</span>
            <span class="demo-row__role">${t(roleKey)}</span>
          </button>`
        )}
      </div>
    </div>
  </div>`;
}

export async function render(ctx) {
  const { lang } = ctx;
  const [tests, labs] = await Promise.all([api.listTests(), api.listLabs()]);
  const user = store.get().user;

  return {
    title: `${t("app.name")} — ${t("app.tag")}`,
    node: html`<div class="landing">
      <section class="hero">
        <div class="container hero__in">
          <div class="hero__copy">
            <span class="pill">${icon("badge-check")} ${t("home.badge")}</span>
            <h1 class="hero__title">${t("home.title")}</h1>
            <p class="hero__sub">${t("home.sub")}</p>
            <div class="hero__cta">
              ${btn(t("home.ctaClient"), { variant: "primary", size: "lg", attrs: `data-go="${path("new-request", { lang })}"` })}
              ${btn(t("home.ctaLab"), { variant: "ghost", size: "lg", attrs: `data-go="${path("feed", { lang })}"` })}
            </div>
            <div class="hero__stats">
              <div><strong>${num(labs.length)}</strong><span>${t("home.statLabs")}</span></div>
              <div><strong>${num(tests.length)}</strong><span>${t("home.statTests")}</span></div>
              <div><strong>${num(1200)}+</strong><span>${t("home.statSamples")}</span></div>
            </div>
          </div>
          ${user
            ? html`<div class="authcard authcard--signed">
                <div class="authcard__body">
                  ${avatar(L(user.name), { size: "lg" })}
                  <h3>${L(user.name)}</h3>
                  <p class="muted">${L(user.org)}</p>
                  ${badge(t("role." + user.role), "brand")}
                  <a class="btn btn--primary btn--block" href="${path(HOME_FOR_ROLE[user.role] || "dashboard", { lang })}">${t("home.continue")}</a>
                  <button class="btn btn--ghost btn--block" data-signout>${t("auth.signOut")}</button>
                </div>
              </div>`
            : authCard({ lang })}
        </div>
      </section>

      <section class="container section" id="how">
        <div class="sec-head">
          <h2>${t("home.how")}</h2>
          <p>${t("home.howSub")}</p>
        </div>
        <div class="steps">
          ${[
            ["1", "home.step1", "home.step1d", "file-text"],
            ["2", "home.step2", "home.step2d", "send"],
            ["3", "home.step3", "home.step3d", "badge-check"],
            ["4", "home.step4", "home.step4d", "wallet"]
          ].map(
            ([n, title, desc, ic]) => html`<div class="step">
              <span class="step__n">${n}</span>
              <span class="step__ic">${icon(ic)}</span>
              <h3>${t(title)}</h3>
              <p>${t(desc)}</p>
            </div>`
          )}
        </div>
      </section>

      <section class="container section" id="tests">
        <div class="sec-head">
          <h2>${t("home.tests")}</h2>
          <p>${t("home.testsSub")}</p>
        </div>
        <div class="test-grid">
          ${tests.map(
            (x) => html`<div class="testcard">
              <div class="testcard__top">
                <span class="testcard__code">${x.code}</span>
                ${badge(t("cat." + x.category), "slate")}
              </div>
              <h3>${L(x.name)}</h3>
              <p>${L(x.desc)}</p>
              <div class="testcard__foot">
                <span>${money(x.basePrice)} <em>${t("common.perSample")}</em></span>
                <span>${t("common.days", { n: num(x.turnaround) })}</span>
              </div>
            </div>`
          )}
        </div>
      </section>

      <section class="container section" id="labs">
        <div class="sec-head">
          <h2>${t("home.labs")}</h2>
          <p>${t("home.labsSub")}</p>
        </div>
        <div class="lab-strip">
          ${labs.map(
            (lab) => html`<div class="labcard">
              ${avatar(L(lab.name), { size: "lg" })}
              <div class="labcard__body">
                <h3>${L(lab.name)} ${lab.verified ? icon("badge-check", "vbadge") : ""}</h3>
                <p class="muted">${L(lab.city)} · ${t("home.completed", { n: num(lab.completed) })}</p>
                <div class="labcard__rating">${icon("star")} ${num(lab.rating)} <span>(${num(lab.reviews)})</span></div>
              </div>
            </div>`
          )}
        </div>
      </section>

      <section class="band">
        <div class="container band__in">
          <h2>${t("home.band")}</h2>
          <p>${t("home.bandSub")}</p>
          ${btn(t("home.ctaClient"), { variant: "primary", size: "lg", attrs: `data-go="${path("new-request", { lang })}"` })}
        </div>
      </section>
    </div>`,

    mount(root) {
      root.querySelectorAll("[data-go]").forEach((b) =>
        b.addEventListener("click", () => { location.hash = b.getAttribute("data-go"); })
      );

      const out = root.querySelector("[data-signout]");
      if (out) out.addEventListener("click", async () => {
        await api.signOut();
        store.set({ user: null });
        ctx.rerender();
      });

      const tabs = root.querySelector("#auth-tabs");
      if (tabs) {
        let mode = "in";
        const signupOnly = root.querySelector(".signup-only");
        const submit = root.querySelector("#auth-submit");
        const err = root.querySelector("#auth-error");
        const setMode = (next) => {
          mode = next;
          tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-mode") === mode));
          signupOnly.hidden = mode !== "up";
          submit.textContent = mode === "up" ? t("auth.signUp") : t("auth.signIn");
          err.hidden = true;
        };
        tabs.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => setMode(b.getAttribute("data-mode"))));

        const showError = (code) => {
          const map = { "no-account": "auth.err.noAccount", "bad-password": "auth.err.badPassword", suspended: "auth.err.suspended", "email-taken": "auth.err.emailTaken", "short-password": "auth.err.short", "bad-email": "auth.err.email" };
          err.textContent = t(map[code] || "auth.err.generic");
          err.hidden = false;
        };

        submit.addEventListener("click", async () => {
          err.hidden = true;
          submit.disabled = true;
          try {
            const email = root.querySelector("#auth-email").value;
            const password = root.querySelector("#auth-password").value;
            let res;
            if (mode === "up") {
              res = await api.signUp({
                name: root.querySelector("#auth-name").value,
                org: root.querySelector("#auth-org").value,
                role: root.querySelector("#auth-role").value,
                email, password
              });
            } else {
              res = await api.signIn({ email, password });
            }
            store.set({ user: res.user, role: res.user.role });
            toast(t("toast.welcome", { name: L(res.user.name) }));
            location.hash = path(HOME_FOR_ROLE[res.user.role] || "dashboard", { lang });
            ctx.rerender();
          } catch (e) {
            showError(e.code);
            submit.disabled = false;
          }
        });

        root.querySelectorAll("[data-demo]").forEach((b) =>
          b.addEventListener("click", async () => {
            root.querySelector("#auth-email").value = b.getAttribute("data-demo");
            root.querySelector("#auth-password").value = "mamal1234";
            submit.click();
          })
        );
      }
    }
  };
}
