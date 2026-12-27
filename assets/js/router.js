/* ============================================================
   Sanad — router
   Hash routing: #/{lang}/{screen}/{id}
   Language is part of the route, so switching it is a real
   navigation that re-renders with dir="rtl" or "ltr".
   ============================================================ */

export const LANGS = ["ar", "en"];

export function parseRoute() {
  const rawHash = (location.hash || "").replace(/^#\/?/, "");
  const [rawPath, rawQuery = ""] = rawHash.split("?");
  const parts = rawPath.split("/").filter(Boolean);
  let lang = null;
  let rest = parts;
  if (LANGS.includes(parts[0])) {
    lang = parts[0];
    rest = parts.slice(1);
  }
  return {
    lang,
    name: rest[0] || "home",
    id: rest[1] || null,
    params: new URLSearchParams(rawQuery)
  };
}

export function path(name = "home", { id = null, lang = "ar" } = {}) {
  return `#/${lang}/${name}${id ? "/" + id : ""}`;
}

export function href(name, opts = {}) {
  const lang = opts.lang || (document.documentElement.lang === "en" ? "en" : "ar");
  return path(name, { ...opts, lang });
}

export function go(name, opts = {}) {
  const target = path(name, opts);
  if (location.hash === target) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    location.hash = target;
  }
}

/** Swap the language segment, keeping the current screen. */
export function switchLang(next) {
  const r = parseRoute();
  go(r.name, { id: r.id, lang: next });
}

export function onChange(fn) {
  window.addEventListener("hashchange", fn);
}

export function scrollTop() {
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}
