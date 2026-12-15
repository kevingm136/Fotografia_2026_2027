import { useSyncExternalStore } from "react";
import { byId, SIZES, type Gender } from "@/data";

/* ---------- localStorage, tolerante a entornos sin almacenamiento ---------- */
export const saved = {
  get<T>(key: string, fallback: T): T {
    try {
      const v = localStorage.getItem("sole:" + key);
      return v ? (JSON.parse(v) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem("sole:" + key, JSON.stringify(value));
    } catch {
      /* almacenamiento no disponible */
    }
  },
};

export interface BagLine {
  pid: string;
  cid: string;
  size: number;
  qty: number;
}
export type Sheet = "bag" | "favs" | "reviews" | "contact" | null;
export type GenderFilter = "todo" | "hombre" | "mujer";

export interface State {
  favs: string[];
  bag: BagLine[];
  gender: GenderFilter;
  product: { pid: string; cid: string } | null;
  sheet: Sheet;
  reviewsFor: string;
  contactText: string;
  theme: "light" | "dark";
  toast: { id: number; text: string; bag: boolean } | null;
  bump: number;
}

const validKey = (pid: string, cid: string) => !!byId(pid)?.colors.some((c) => c.id === cid);
const sizesFor = (pid: string) => SIZES[(byId(pid)?.gender ?? "unisex") as Gender];

let state: State = {
  favs: saved.get<string[]>("favs", []).filter((k) => typeof k === "string" && validKey(...(k.split("/") as [string, string]))),
  bag: saved
    .get<BagLine[]>("bag", [])
    .filter((l) => l && validKey(l.pid, l.cid) && sizesFor(l.pid).includes(l.size) && l.qty > 0 && l.qty < 10),
  gender: "todo",
  product: null,
  sheet: null,
  reviewsFor: "aero",
  contactText: "",
  theme: saved.get<"light" | "dark">("theme", "light") === "dark" ? "dark" : "light",
  toast: null,
  bump: 0,
};

const listeners = new Set<() => void>();

export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const next = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...next };
  if ("favs" in next) saved.set("favs", state.favs);
  if ("bag" in next) saved.set("bag", state.bag);
  if ("theme" in next) saved.set("theme", state.theme);
  listeners.forEach((l) => l());
}
export const getState = () => state;

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => select(state),
  );
}

/* Otras pestañas: mantener favoritos y bolsa sincronizados */
addEventListener("storage", (e) => {
  if (e.key === "sole:favs" || e.key === "sole:bag") {
    state = {
      ...state,
      favs: saved.get("favs", state.favs),
      bag: saved.get("bag", state.bag),
    };
    listeners.forEach((l) => l());
  }
});

/* ---------- Acciones ---------- */
let toastId = 0;
export function toast(text: string, bag = false) {
  setState({ toast: { id: ++toastId, text, bag } });
}

export function toggleFav(pid: string, cid: string) {
  const key = `${pid}/${cid}`;
  const on = state.favs.includes(key);
  setState({ favs: on ? state.favs.filter((k) => k !== key) : [key, ...state.favs] });
  return !on;
}

export function addToBag(pid: string, cid: string, size: number) {
  const i = state.bag.findIndex((l) => l.pid === pid && l.cid === cid && l.size === size);
  const bag = state.bag.map((l) => ({ ...l }));
  if (i >= 0) bag[i].qty = Math.min(9, bag[i].qty + 1);
  else bag.unshift({ pid, cid, size, qty: 1 });
  setState({ bag, bump: state.bump + 1 });
}

export function setQty(index: number, qty: number) {
  const bag = state.bag.map((l) => ({ ...l }));
  if (qty <= 0) bag.splice(index, 1);
  else bag[index].qty = Math.min(9, qty);
  setState({ bag });
}

export function openProduct(pid: string, cid?: string) {
  const p = byId(pid);
  if (!p) return;
  const color = cid && p.colors.some((c) => c.id === cid) ? cid : p.colors[0].id;
  setState({ product: { pid, cid: color } });
}

export function openSheet(sheet: Sheet, extra: Partial<State> = {}) {
  setState({ sheet, ...extra });
}
