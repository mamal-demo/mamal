/* ============================================================
   معمل — bilingual dictionary and formatters.
   Keys live in ./strings/*.js as [key, ar, en] rows.
   ============================================================ */
import core from "./strings/core.js";
import client from "./strings/client.js";
import lab from "./strings/lab.js";
import admin from "./strings/admin.js";

const ROWS = [...core, ...client, ...lab, ...admin];

export const dict = { ar: {}, en: {} };
for (const [key, ar, en] of ROWS) {
  dict.ar[key] = ar;
  dict.en[key] = en;
}

let current = "ar";
export const setLang = (lang) => { current = lang === "en" ? "en" : "ar"; };
export const getLang = () => current;

export function t(key, vars) {
  const table = dict[current] || dict.ar;
  let text = table[key];
  if (text === undefined) text = dict.ar[key] ?? key;
  if (!vars) return text;
  return String(text).replace(/\{(\w+)\}/g, (m, name) => (vars[name] !== undefined ? vars[name] : m));
}

/** Pick the active language out of a {ar, en} pair. */
export const L = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  return value[current] ?? value.ar ?? value.en ?? "";
};

// Western digits in both languages: Egyptian products use them, and ٥ vs ٠
// is unreadable at a glance in a demo.
export const num = (n) => new Intl.NumberFormat("en-US").format(Number(n || 0));

export const money = (n) =>
  current === "ar"
    ? `${new Intl.NumberFormat("en-US").format(Math.round(Number(n || 0)))} ج.م`
    : `${new Intl.NumberFormat("en-US").format(Math.round(Number(n || 0)))} EGP`;

export function date(iso, opts = {}) {
  if (!iso) return "—";
  const d = new Date(String(iso).length <= 10 ? iso + "T00:00:00" : iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return new Intl.DateTimeFormat(current === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric", month: "short", year: opts.year === false ? undefined : "numeric"
  }).format(d);
}

export const monthLabel = (ym) => {
  const [y, m] = String(ym).split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return new Intl.DateTimeFormat(current === "ar" ? "ar-EG" : "en-GB", { month: "short" }).format(d);
};

export const daysLeft = (iso) => {
  if (!iso) return null;
  const end = new Date(String(iso).length <= 10 ? iso + "T00:00:00" : iso).getTime();
  return Math.ceil((end - Date.now()) / 86400000);
};
