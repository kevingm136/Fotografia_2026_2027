import { useEffect } from "react";
import { IconBrandWhatsapp, IconHeart, IconHome, IconMan, IconShoppingBag, IconWoman } from "@tabler/icons-react";
import { FloatingDock } from "@/components/ui/floating-dock";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Catalog } from "@/components/Catalog";
import { ProductPanel } from "@/components/ProductPanel";
import { BagSheet, ContactSheet, FavSheet, ReviewsSheet } from "@/components/Sheets";
import { Toast } from "@/components/bits";
import { CATEGORIES, byId } from "@/data";
import { openProduct, openSheet, setState, useStore } from "@/lib/store";

const SECTIONS = new Set(["catalogo", ...CATEGORIES.map((c) => c.id)]);

/* Cada enlace interno (#algo) abre un panel o lleva a una sección */
function route(hash: string, el?: HTMLElement | null): boolean {
  const id = hash.replace(/^#/, "");
  if (!id) return false;
  const scrollTo = (target: string) =>
    requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  if (byId(id)) {
    openProduct(id, el?.dataset.cid);
    return true;
  }
  switch (id) {
    case "bolsa":
      openSheet("bag");
      return true;
    case "favoritos":
      openSheet("favs");
      return true;
    case "contacto":
      openSheet("contact", { contactText: el?.dataset.text ?? "" });
      return true;
    case "hombre":
    case "mujer":
    case "todo":
      setState({ gender: id, product: null, sheet: null });
      scrollTo("catalogo");
      return true;
    case "inicio":
      setState({ product: null, sheet: null });
      window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return true;
  }
  if (SECTIONS.has(id)) {
    setState({ product: null, sheet: null });
    scrollTo(id);
    return true;
  }
  return false;
}

function replaceHash(hash: string) {
  try {
    history.replaceState(null, "", hash || location.pathname + location.search);
  } catch {
    /* entorno sin historial */
  }
}

export default function App() {
  const theme = useStore((s) => s.theme);
  const product = useStore((s) => s.product?.pid);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0F0F0E" : "#F2F2F0");
  }, [theme]);

  /* Enlace directo al abrir la página y clics en enlaces internos */
  useEffect(() => {
    if (location.hash) route(location.hash);
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest?.("a[href^='#']") as HTMLAnchorElement | null;
      if (!a) return;
      if (route(a.getAttribute("href")!, a)) e.preventDefault();
    };
    const onHash = () => route(location.hash);
    document.addEventListener("click", onClick);
    addEventListener("hashchange", onHash);
    return () => {
      document.removeEventListener("click", onClick);
      removeEventListener("hashchange", onHash);
    };
  }, []);

  /* La dirección refleja el modelo abierto, para poder compartirlo */
  useEffect(() => {
    replaceHash(product ? `#${product}` : "");
  }, [product]);

  const icon = "h-full w-full text-neutral-500 dark:text-neutral-300";
  const dock = [
    { title: "Inicio", icon: <IconHome className={icon} />, href: "#inicio" },
    { title: "Hombre", icon: <IconMan className={icon} />, href: "#hombre" },
    { title: "Mujer", icon: <IconWoman className={icon} />, href: "#mujer" },
    { title: "Favoritos", icon: <IconHeart className={icon} />, href: "#favoritos" },
    { title: "Bolsa", icon: <IconShoppingBag className={icon} />, href: "#bolsa" },
    { title: "WhatsApp", icon: <IconBrandWhatsapp className="h-full w-full text-[#1f9d55]" />, href: "#contacto" },
  ];

  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Catalog />
      </main>
      <footer className="mx-auto max-w-[1480px] px-3 pb-32 sm:px-6">
        <div className="flex flex-col gap-6 rounded-[32px] bg-surface p-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[40px] leading-none font-black tracking-[-0.05em]">
              sole<span className="text-muted">.</span>
            </p>
            <p className="mt-2 max-w-[360px] text-[15px] text-muted">
              Tenis pensados para caminar tu ciudad. Envíos a toda Colombia y cambios gratis por 30 días.
            </p>
          </div>
          <nav aria-label="Pie de página" className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-bold">
            <a href="#hombre" className="hover:underline">Hombre</a>
            <a href="#mujer" className="hover:underline">Mujer</a>
            <a href="#catalogo" className="hover:underline">Catálogo</a>
            <a href="#contacto" className="hover:underline">WhatsApp</a>
          </nav>
        </div>
        <p className="mt-4 px-2 text-[13px] text-muted">
          Tienda de muestra. Los modelos, precios en pesos colombianos y reseñas son ilustrativos.
        </p>
      </footer>

      <FloatingDock
        items={dock}
        desktopClassName="glass fixed bottom-4 left-1/2 z-40 -translate-x-1/2 bg-white/45 dark:bg-neutral-900/55"
        mobileClassName="fixed right-4 bottom-4 z-40"
      />

      <ProductPanel />
      <BagSheet />
      <FavSheet />
      <ReviewsSheet />
      <ContactSheet />
      <Toast />
    </>
  );
}
