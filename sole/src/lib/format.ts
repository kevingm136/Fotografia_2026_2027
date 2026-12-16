import { FREE_SHIPPING, SHIPPING_FEE, VIEWS, WHATSAPP_NUMBER, byId, type View } from "@/data";
import type { BagLine } from "./store";

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const money = (n: number) => cop.format(n);

/** Resolves an asset path; the single-file build embeds images in window.__SOLE_IMG. */
export const asset = (path: string): string =>
  (globalThis as { __SOLE_IMG?: Record<string, string> }).__SOLE_IMG?.[path] ?? path;

export const src = (pid: string, cid: string, view: View | "card", size?: "sm" | "xs") =>
  asset(`assets/shoes/${pid}/${cid}/${view}${size ? "-" + size : ""}.webp`);

export const viewLabel = (v: View) => VIEWS.find((x) => x.id === v)!.label;

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function totals(bag: BagLine[]) {
  const items = bag.reduce((n, l) => n + l.qty, 0);
  const subtotal = bag.reduce((n, l) => n + (byId(l.pid)?.price ?? 0) * l.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
  return { items, subtotal, shipping, total: subtotal + shipping };
}

export function waLink(text: string) {
  const base = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function orderMessage(bag: BagLine[]) {
  const t = totals(bag);
  const lines = bag.map((l) => {
    const p = byId(l.pid)!;
    const c = p.colors.find((x) => x.id === l.cid)!;
    return `• ${p.name} – ${c.name} – Talla ${l.size} – x${l.qty} – ${money(p.price * l.qty)}`;
  });
  return [
    "¡Hola Sole! Quiero hacer este pedido:",
    "",
    ...lines,
    "",
    `Subtotal: ${money(t.subtotal)}`,
    `Envío: ${t.shipping ? money(t.shipping) : "Gratis"}`,
    `Total: ${money(t.total)}`,
  ].join("\n");
}

export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
