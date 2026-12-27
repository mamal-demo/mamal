/* ============================================================
   Sanad — UI kit
   Template helpers, icons, and small components shared by pages.
   Everything returns { __raw } so nested HTML is not re-escaped.
   ============================================================ */

import { t } from "./i18n.js";

/* ---------------- templating ---------------- */
export const raw = (s) => ({ __raw: String(s) });
export const toHTML = (x) => {
  if (x == null || x === false) return "";
  if (Array.isArray(x)) return x.map(toHTML).join("");
  if (x.__raw !== undefined) return x.__raw;
  return esc(String(x));
};

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Tagged template: interpolated values are escaped unless they are raw(). */
export function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) {
    out += renderValue(vals[i]) + strings[i + 1];
  }
  return raw(out);
}

function renderValue(v) {
  if (v == null || v === false) return "";
  if (Array.isArray(v)) return v.map(renderValue).join("");
  if (v.__raw !== undefined) return v.__raw;
  return esc(String(v));
}

export const join = (arr, sep = "") => raw(arr.map(toHTML).join(sep));

/* ---------------- icons ---------------- */
const P = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.6 16.6 21 21"/>',
  star: '<path d="M12 2.9l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.46 6.3 20.46l1.09-6.35-4.62-4.5 6.38-.93z" fill="currentColor" stroke="none"/>',
  "star-line": '<path d="M12 3.6l2.5 5.1 5.6.8-4.05 3.95.96 5.6L12 16.4l-5.01 2.65.96-5.6L3.9 9.5l5.6-.8z"/>',
  check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
  "check-circle": '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.5"/>',
  "chevron-down": '<path d="M6 9.5 12 15.5 18 9.5"/>',
  "chevron-right": '<path d="M9.5 6 15.5 12 9.5 18"/>',
  "chevron-left": '<path d="M14.5 6 8.5 12 14.5 18"/>',
  "arrow-right": '<path d="M4.5 12h14"/><path d="M13 6.5 18.5 12 13 17.5"/>',
  "arrow-left": '<path d="M19.5 12h-14"/><path d="M11 6.5 5.5 12 11 17.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 9.5h17M3.5 14.5h17"/><path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18z"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c0-3.6 3.4-5.6 7.5-5.6s7.5 2 7.5 5.6"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M2.8 20c0-3.2 2.8-5 6.2-5s6.2 1.8 6.2 5"/><path d="M16 5.4a3.2 3.2 0 0 1 0 6.2M17.6 15.2c2.2.5 3.6 1.9 3.6 4.3"/>',
  briefcase: '<rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5"/><path d="M3 12.5h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.2V12l3.2 2"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="17" cy="14.5" r="1.2" fill="currentColor" stroke="none"/>',
  message: '<path d="M20.5 12a7.6 7.6 0 0 1-7.6 7.6H8.4L4 22l1.2-4.3A7.6 7.6 0 1 1 20.5 12z"/>',
  shield: '<path d="M12 3.2 19 6v5.8c0 4.6-3.2 7.6-7 8.9-3.8-1.3-7-4.3-7-8.9V6z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sparkles: '<path d="M12 3.5l1.7 4.3 4.3 1.7-4.3 1.7L12 15.5l-1.7-4.3L6 9.5l4.3-1.7z"/><path d="M18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  "map-pin": '<path d="M12 21s6.5-5.6 6.5-10.4A6.5 6.5 0 0 0 5.5 10.6C5.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.4" r="2.4"/>',
  "file-text": '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M14 3.5v5h5M9 13h6M9 17h4"/>',
  layout: '<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9.5h17M10 9.5V20"/>',
  code: '<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5"/>',
  pen: '<path d="M12 20.5h8.5"/><path d="M16.2 3.9a2.1 2.1 0 0 1 3 3L7.6 18.6l-4 1 1-4z"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.9 0-1.6-1.6-1.9-1.6-3.2 0-1 .8-1.8 1.9-1.8H16a5 5 0 0 0 5-5C21 5.6 17 3 12 3z"/><circle cx="8" cy="10" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="10" r="1.1" fill="currentColor" stroke="none"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16V11M12.5 16V7.5M17 16v-3.5"/>',
  languages: '<path d="M3.5 6h8M7.5 6c0 4-2 7-4 8.5"/><path d="M5 10.5c1.2 2.2 3 3.6 5 4.5"/><path d="M12.5 20l4-11 4 11M14 16.5h5"/>',
  video: '<rect x="3" y="6" width="12.5" height="12" rx="2.5"/><path d="M15.5 11l5-3v8l-5-3z"/>',
  calculator: '<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><path d="M8 7.5h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.4"/>',
  alert: '<path d="M12 4 3 20h18z"/><path d="M12 10v4M12 17v.4"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.6 7.5 12 13l8.4-5.5"/>',
  "arrow-up-right": '<path d="M7 17 17 7"/><path d="M9 7h8v8"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.4"/><path d="M20 4.5V11h-6.2"/>',
  download: '<path d="M12 4v11"/><path d="M7.5 11 12 15.5 16.5 11"/><path d="M4.5 20h15"/>',
  building: '<rect x="4" y="3.5" width="10" height="17" rx="1.5"/><path d="M14 9h5.5a1 1 0 0 1 1 1v10.5"/><path d="M7.5 7.5h3M7.5 11h3M7.5 14.5h3"/>',
  layers: '<path d="M12 3.5 3.5 8l8.5 4.5L20.5 8z"/><path d="M3.5 12.5 12 17l8.5-4.5"/>',
  zap: '<path d="M13 3 5 13.5h5.5L11 21l8-10.5h-5.5z"/>',
  ticket: '<path d="M4 8.5V6.5h16v2a2.5 2.5 0 0 0 0 5v2.5H4V13.5a2.5 2.5 0 0 0 0-5z"/><path d="M12 7.5v9"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
  "badge-check": '<path d="M12 3.2 14.4 5l2.9-.2.6 2.8 2.3 1.8-1.3 2.6 1.3 2.6-2.3 1.8-.6 2.8-2.9-.2L12 20.8 9.6 19l-2.9.2-.6-2.8-2.3-1.8 1.3-2.6-1.3-2.6 2.3-1.8.6-2.8 2.9.2z"/><path d="M9 12.2l2 2 4-4"/>',
  "credit-card": '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18"/>',
  send: '<path d="M21 4 3 11l7 2.6L13 21z"/><path d="M21 4 10.5 14.5"/>'
};

export function icon(name, cls = "") {
  const body = P[name] || P.info;
  return raw(
    `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
  );
}

/* ---------------- avatars ---------------- */
const GRADIENTS = [
  ["#2c5ce6", "#16306f"],
  ["#0e9f7e", "#0b6b53"],
  ["#6d4bd6", "#3b2596"],
  ["#d97706", "#9a4a06"],
  ["#0e7490", "#0b4f63"],
  ["#be3d63", "#8c2444"],
  ["#4b6a3f", "#2f4a28"],
  ["#4353a6", "#232f6b"]
];

export function hash(str) {
  let h = 0;
  for (let i = 0; i < String(str).length; i++) h = (h * 31 + String(str).charCodeAt(i)) >>> 0;
  return h;
}

export function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] || "") + (parts[1][0] || "");
}

export function avatar(name, { size = "", cls = "", status = false } = {}) {
  const [a, b] = GRADIENTS[hash(name) % GRADIENTS.length];
  const style = `background:linear-gradient(145deg, ${a}, ${b})`;
  return raw(
    `<span class="avatar ${size} ${cls}" style="${style}" aria-hidden="true">${esc(
      initials(name)
    )}${status ? '<span class="avatar__status"></span>' : ""}</span>`
  );
}

/** Deterministic gradient artwork used instead of stock photos. */
export function thumb(seed, label = "") {
  const h = hash(seed);
  const [a] = GRADIENTS[h % GRADIENTS.length] || GRADIENTS[0];
  const [b] = GRADIENTS[(h >>> 3) % GRADIENTS.length] || GRADIENTS[1];
  const angle = 100 + (h % 80);
  return raw(
    `<div class="thumb" style="background:linear-gradient(${angle}deg, ${a}, ${b})">${
      label ? `<span class="thumb__label">${esc(label)}</span>` : ""
    }</div>`
  );
}

/* ---------------- small components ---------------- */
export function badge(text, variant = "") {
  return raw(`<span class="badge ${variant ? "badge--" + variant : ""}">${esc(text)}</span>`);
}

export function stars(value, max = 5) {
  const full = Math.round(value);
  let out = "";
  for (let i = 1; i <= max; i++) {
    out += `<svg class="icon ${i <= full ? "" : "icon--off"}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.9l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.46 6.3 20.46l1.09-6.35-4.62-4.5 6.38-.93z"/></svg>`;
  }
  return raw(`<span class="stars">${out}</span>`);
}

export function rating(value, count) {
  return raw(
    `<span class="rating">${toHTML(icon("star"))}<span class="num">${value.toFixed(
      1
    )}</span>${count != null ? `<span class="count">(${count})</span>` : ""}</span>`
  );
}

export function btn(label, opts = {}) {
  const {
    variant = "primary",
    size = "",
    href = null,
    attrs = "",
    iconName = null,
    iconEnd = null,
    block = false,
    disabled = false
  } = opts;
  const cls = `btn btn--${variant}${size ? " btn--" + size : ""}${block ? " btn--block" : ""}`;
  const inner = `${iconName ? toHTML(icon(iconName)) : ""}<span class="btn-label">${esc(
    label
  )}</span>${iconEnd ? toHTML(icon(iconEnd)) : ""}`;
  if (href) return raw(`<a class="${cls}" href="${esc(href)}" ${attrs}>${inner}</a>`);
  return raw(
    `<button type="button" class="${cls}" ${disabled ? "disabled" : ""} ${attrs}>${inner}</button>`
  );
}

export function emptyState({ iconName = "file-text", title, text, action = null }) {
  return raw(`<div class="empty">
    <div class="empty__art">${toHTML(icon(iconName))}</div>
    <h3>${esc(title)}</h3>
    <p>${esc(text)}</p>
    ${action ? toHTML(action) : ""}
  </div>`);
}

export function skeletonCard() {
  return raw(`<div class="card card--pad" aria-hidden="true">
    <div class="row gap-3" style="margin-bottom:16px">
      <div class="skel skel--circle" style="width:44px;height:44px"></div>
      <div style="flex:1">
        <div class="skel skel--line" style="width:45%;margin-bottom:8px"></div>
        <div class="skel skel--line" style="width:65%"></div>
      </div>
    </div>
    <div class="skel skel--line" style="margin-bottom:8px"></div>
    <div class="skel skel--line" style="width:80%"></div>
  </div>`);
}

export function skeletonPage() {
  return raw(`<div class="container page">
    <div class="skel skel--line" style="width:180px;margin-bottom:20px"></div>
    <div class="skel skel--title" style="height:34px;width:46%;margin-bottom:14px"></div>
    <div class="skel skel--line" style="width:64%;margin-bottom:28px"></div>
    <div class="grid grid-3">${skeletonCard()}${skeletonCard()}${skeletonCard()}</div>
  </div>`);
}

/* ---------------- toasts ---------------- */
export function toast(message, type = "success", ms = 3400) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const node = document.createElement("div");
  node.className = `toast toast--${type}`;
  node.setAttribute("role", "status");
  const iconName = type === "error" ? "alert" : type === "info" ? "info" : "check";
  node.innerHTML = `<span class="toast__icon">${toHTML(icon(iconName))}</span><span>${esc(
    message
  )}</span>`;
  root.appendChild(node);
  setTimeout(() => {
    node.style.transition = "opacity 200ms ease, transform 200ms ease";
    node.style.opacity = "0";
    node.style.transform = "translateY(6px)";
    setTimeout(() => node.remove(), 220);
  }, ms);
}

/* ---------------- modal ---------------- */
export function openModal({ title, body, actions = [], wide = false }) {
  const root = document.getElementById("modal-root");
  const wrap = document.createElement("div");
  wrap.className = "modal-backdrop";
  wrap.innerHTML = `<div class="modal ${wide ? "modal--wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(
    title
  )}">
      <div class="modal__head">
        <h3>${esc(title)}</h3>
        <button type="button" class="btn btn--ghost btn--sm btn--icon" data-close aria-label="${esc(
          t("common.close")
        )}">${toHTML(icon("x"))}</button>
      </div>
      <div class="modal__body">${body}</div>
      <div class="modal__foot"></div>
    </div>`;

  const close = () => {
    wrap.remove();
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => {
    if (e.key === "Escape") close();
  };
  document.addEventListener("keydown", onKey);
  wrap.addEventListener("click", (e) => {
    if (e.target === wrap || e.target.closest("[data-close]")) close();
  });

  const foot = wrap.querySelector(".modal__foot");
  actions.forEach((a, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `btn btn--${a.variant || "secondary"}`;
    b.textContent = a.label;
    if (i === 0 && a.primary) b.className = "btn btn--primary";
    b.addEventListener("click", async () => {
      const keep = a.onClick ? await a.onClick(close) : false;
      if (keep !== true) close();
    });
    foot.appendChild(b);
  });
  if (!actions.length) foot.remove();

  root.appendChild(wrap);
  const first = wrap.querySelector(".modal__foot .btn--primary, .modal__foot .btn");
  if (first) first.focus();
  return close;
}

/* ---------------- misc ---------------- */
export function priceRange(min, max) {
  return raw(
    `<span class="num">${new Intl.NumberFormat("en-US").format(min)} – ${new Intl.NumberFormat(
      "en-US"
    ).format(max)}</span>`
  );
}

export function sectionHead(title, sub, action = null) {
  return raw(`<div class="section-head">
    <div><h2>${esc(title)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ""}</div>
    ${action ? toHTML(action) : ""}
  </div>`);
}

/** Small helper: attach a listener set to a root, cleaned on next render. */
export function on(root, selector, event, handler) {
  root.querySelectorAll(selector).forEach((el) => el.addEventListener(event, handler));
}

/** Screen title block: crumbs, h1, subtitle and page-level actions. */
export function pageHead({ title, sub = null, actions = null, crumbs = null }) {
  return raw(`<div class="screen-head">
    ${crumbs ? `<nav class="crumbs">${toHTML(crumbs)}</nav>` : ""}
    <div class="screen-head__row">
      <div class="screen-head__text">
        <h1>${esc(title)}</h1>
        ${sub ? `<p class="sub">${esc(sub)}</p>` : ""}
      </div>
      ${actions ? `<div class="screen-head__actions">${toHTML(actions)}</div>` : ""}
    </div>
  </div>`);
}

/** A KPI tile: label, value, optional note and icon. */
export function kpi({ label, value, note = null, iconName = "chart", tone = "" }) {
  return raw(`<div class="kpi ${tone ? "kpi--" + tone : ""}">
    <div class="kpi__top"><span class="kpi__label">${esc(label)}</span>
      <span class="kpi__icon">${toHTML(icon(iconName))}</span></div>
    <div class="kpi__value num">${esc(value)}</div>
    ${note ? `<div class="kpi__note">${esc(note)}</div>` : ""}
  </div>`);
}
