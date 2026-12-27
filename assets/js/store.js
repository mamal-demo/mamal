/* Small observable store: language, role, signed-in user, request draft. */
const KEY = "mamal.state.v1";

const empty = () => ({
  lang: "ar",
  role: "client",
  user: null,
  draft: { title: "", sample: "", desc: "", testIds: [], quantity: 1, deadline: "", budgetMin: "", budgetMax: "", city: "", step: 1 }
});

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw);
    const base = empty();
    return { ...base, ...parsed, draft: { ...base.draft, ...(parsed.draft || {}) } };
  } catch {
    return empty();
  }
}

let state = read();
const listeners = new Set();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

export const store = {
  get: () => state,
  set(patch) {
    state = { ...state, ...patch };
    persist();
    listeners.forEach((fn) => fn(state));
    return state;
  },
  setDraft(patch) {
    state = { ...state, draft: { ...state.draft, ...patch } };
    persist();
    listeners.forEach((fn) => fn(state));
    return state;
  },
  clearDraft() {
    state = { ...state, draft: empty().draft };
    persist();
    return state;
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
};
