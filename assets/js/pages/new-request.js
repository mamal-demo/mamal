/* Screen 3 — new request, three steps */
import { t, L, num, money } from "../i18n.js";
import { html, icon, btn, badge, pageHead, toast } from "../ui.js";
import { store } from "../store.js";
import { path } from "../router.js";
import * as api from "../api.js";

export async function render(ctx) {
  const { lang } = ctx;
  const tests = await api.listTests();
  const d = store.get().draft;
  const step = Number(d.step || 1);
  const chosen = tests.filter((x) => (d.testIds || []).includes(x.id));
  const estimate = chosen.reduce((n, x) => n + x.basePrice, 0) * Number(d.quantity || 1);

  const stepsBar = html`<ol class="steps-bar">
    ${[["1", "nreq.step1"], ["2", "nreq.step2"], ["3", "nreq.step3"]].map(
      ([n, key]) => html`<li class="${Number(n) === step ? "is-on" : Number(n) < step ? "is-done" : ""}">
        <span>${Number(n) < step ? icon("check") : n}</span>${t(key)}
      </li>`
    )}
  </ol>`;

  const step1 = html`<div class="card pad">
    <label class="field">
      <span class="label">${t("nreq.titleField")}</span>
      <input class="input" id="f-title" value="${d.title || ""}" placeholder="${t("nreq.titlePh")}" />
    </label>
    <div class="form-row">
      <label class="field">
        <span class="label">${t("nreq.sample")}</span>
        <input class="input" id="f-sample" value="${d.sample || ""}" placeholder="${t("nreq.samplePh")}" />
      </label>
      <label class="field">
        <span class="label">${t("nreq.city")}</span>
        <input class="input" id="f-city" value="${d.city || "القاهرة"}" />
      </label>
    </div>
    <label class="field">
      <span class="label">${t("nreq.desc")}</span>
      <textarea class="textarea" id="f-desc" rows="4" placeholder="${t("nreq.descPh")}">${d.desc || ""}</textarea>
    </label>
    <div class="field">
      <span class="label">${t("nreq.tests")}</span>
      <div class="test-pick">
        ${tests.map(
          (x) => html`<label class="test-pick__item ${(d.testIds || []).includes(x.id) ? "is-on" : ""}">
            <input type="checkbox" data-test="${x.id}" ${(d.testIds || []).includes(x.id) ? "checked" : ""} />
            <span class="test-pick__code">${x.code}</span>
            <span class="test-pick__name">${L(x.name)}</span>
            <span class="test-pick__price">${money(x.basePrice)}</span>
          </label>`
        )}
      </div>
    </div>
  </div>`;

  const step2 = html`<div class="card pad">
    <div class="form-row">
      <label class="field">
        <span class="label">${t("nreq.quantity")}</span>
        <input class="input" id="f-qty" type="number" min="1" value="${d.quantity || 1}" />
      </label>
      <label class="field">
        <span class="label">${t("nreq.unit")}</span>
        <input class="input" id="f-unit" value="${d.unit || "عينة"}" />
      </label>
      <label class="field">
        <span class="label">${t("nreq.deadline")}</span>
        <input class="input" id="f-deadline" type="date" value="${d.deadline || ""}" />
      </label>
    </div>
    <div class="form-row">
      <label class="field">
        <span class="label">${t("nreq.budgetMin")}</span>
        <div class="input-group">
          <input class="input" id="f-bmin" type="number" min="0" step="500" value="${d.budgetMin || ""}" />
          <span class="input-suffix">${t("common.egp")}</span>
        </div>
      </label>
      <label class="field">
        <span class="label">${t("nreq.budgetMax")}</span>
        <div class="input-group">
          <input class="input" id="f-bmax" type="number" min="0" step="500" value="${d.budgetMax || ""}" />
          <span class="input-suffix">${t("common.egp")}</span>
        </div>
      </label>
    </div>
    <div class="estimate">
      <div>
        <span class="muted">${t("nreq.estimate")}</span>
        <strong>${money(estimate)}</strong>
      </div>
      <p>${t("nreq.estimateNote")}</p>
    </div>
  </div>`;

  const step3 = html`<div class="card pad">
    <h3 class="card-title">${t("nreq.review")}</h3>
    <dl class="review">
      <div><dt>${t("nreq.titleField")}</dt><dd>${d.title || "—"}</dd></div>
      <div><dt>${t("nreq.sample")}</dt><dd>${d.sample || "—"}</dd></div>
      <div><dt>${t("nreq.tests")}</dt><dd class="chips">${chosen.map((x) => html`<span class="chip">${x.code}</span>`)}</dd></div>
      <div><dt>${t("nreq.quantity")}</dt><dd>${num(d.quantity || 1)} ${d.unit || ""}</dd></div>
      <div><dt>${t("nreq.deadline")}</dt><dd>${d.deadline || "—"}</dd></div>
      <div><dt>${t("common.budget")}</dt><dd>${money(d.budgetMin || 0)} – ${money(d.budgetMax || 0)}</dd></div>
      <div><dt>${t("common.city")}</dt><dd>${d.city || "—"}</dd></div>
      <div><dt>${t("nreq.estimate")}</dt><dd>${money(estimate)}</dd></div>
    </dl>
    <p class="form-error" id="f-error" hidden></p>
  </div>`;

  return {
    title: `${t("nreq.title")} · ${t("app.name")}`,
    node: html`<div class="container page page--narrow">
      ${pageHead({ title: t("nreq.title"), sub: t("nreq.sub") })}
      ${stepsBar}
      ${step === 1 ? step1 : step === 2 ? step2 : step3}
      <div class="wizard-foot">
        ${step > 1 ? btn(t("common.back"), { variant: "ghost", attrs: 'id="back"' }) : html`<span></span>`}
        ${step < 3
          ? btn(t("common.next"), { variant: "primary", attrs: 'id="next"' })
          : btn(t("nreq.publish"), { variant: "primary", iconName: "send", attrs: 'id="publish"' })}
      </div>
    </div>`,

    mount(root) {
      const collect = () => {
        const val = (id) => { const el = root.querySelector(id); return el ? el.value : ""; };
        const ids = [...root.querySelectorAll("[data-test]")].filter((c) => c.checked).map((c) => c.getAttribute("data-test"));
        store.setDraft({
          title: val("#f-title") || store.get().draft.title,
          sample: val("#f-sample") || store.get().draft.sample,
          desc: val("#f-desc") || store.get().draft.desc,
          city: val("#f-city") || store.get().draft.city,
          testIds: root.querySelector("#f-title") ? ids : store.get().draft.testIds,
          quantity: val("#f-qty") || store.get().draft.quantity,
          unit: val("#f-unit") || store.get().draft.unit,
          deadline: val("#f-deadline") || store.get().draft.deadline,
          budgetMin: val("#f-bmin") || store.get().draft.budgetMin,
          budgetMax: val("#f-bmax") || store.get().draft.budgetMax
        });
      };

      root.querySelectorAll("[data-test]").forEach((c) =>
        c.addEventListener("change", () => {
          collect();
          ctx.rerender();
        })
      );

      const err = root.querySelector("#f-error");
      const fail = (key) => {
        if (err) { err.textContent = t(key); err.hidden = false; }
        return false;
      };

      const next = root.querySelector("#next");
      if (next) next.addEventListener("click", () => {
        collect();
        const d = store.get().draft;
        if (d.step === 1) {
          if (!String(d.title || "").trim()) return fail("nreq.errTitle");
          if (!(d.testIds || []).length) return fail("nreq.errTests");
        }
        if (d.step === 2) {
          if (Number(d.quantity || 0) < 1) return fail("nreq.errQty");
          if (Number(d.budgetMax || 0) <= Number(d.budgetMin || 0)) return fail("nreq.errBudget");
        }
        store.setDraft({ step: Number(d.step || 1) + 1 });
        ctx.rerender();
      });

      const back = root.querySelector("#back");
      if (back) back.addEventListener("click", () => {
        collect();
        store.setDraft({ step: Math.max(1, Number(store.get().draft.step || 1) - 1) });
        ctx.rerender();
      });

      const pub = root.querySelector("#publish");
      if (pub) pub.addEventListener("click", async () => {
        pub.disabled = true;
        const d = store.get().draft;
        try {
          const { request } = await api.createRequest({
            title: d.title, sample: d.sample, desc: d.desc, testIds: d.testIds,
            quantity: Number(d.quantity || 1), unit: d.unit, deadline: d.deadline,
            budgetMin: Number(d.budgetMin || 0), budgetMax: Number(d.budgetMax || 0), city: d.city
          });
          store.clearDraft();
          toast(t("nreq.published"));
          location.hash = path("request", { lang, id: request.id });
        } catch (e) {
          pub.disabled = false;
          toast(t("toast.error"), "error");
        }
      });
    }
  };
}
