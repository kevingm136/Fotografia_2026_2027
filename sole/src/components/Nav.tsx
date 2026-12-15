import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { IconHeart, IconMoon, IconShoppingBag, IconSun } from "@tabler/icons-react";
import { GooeyInput } from "@/components/ui/gooey-input";
import { CountBadge, IconButton } from "@/components/bits";
import { CATEGORIES, GENDER_LABEL, PRODUCTS, type Product } from "@/data";
import { money, src, totals } from "@/lib/format";
import { openProduct, setState, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function search(text: string): { p: Product; cid: string }[] {
  const q = norm(text.trim());
  if (!q) return [];
  const out: { p: Product; cid: string; score: number }[] = [];
  for (const p of PRODUCTS) {
    const cat = CATEGORIES.find((c) => c.id === p.category)!.label;
    const hay = norm([p.name, p.sub, cat, GENDER_LABEL[p.gender], p.tag].join(" "));
    const color = p.colors.find((c) => norm(c.name).includes(q));
    const name = norm(p.name).startsWith(q) ? 3 : 0;
    if (name || hay.includes(q) || color) {
      out.push({ p, cid: color?.id ?? p.colors[0].id, score: name + (hay.includes(q) ? 1 : 0) });
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 6);
}

function Search({ onOpen }: { onOpen: (open: boolean) => void }) {
  const [value, setValue] = useState("");
  const [active, setActive] = useState(0);
  const [narrow, setNarrow] = useState(() => matchMedia("(max-width: 640px)").matches);
  const wrap = useRef<HTMLDivElement>(null);
  const results = useMemo(() => search(value), [value]);
  const show = value.trim().length > 0;

  useEffect(() => {
    const mq = matchMedia("(max-width: 640px)");
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  useEffect(() => setActive(0), [value]);

  const choose = (i: number) => {
    const r = results[i];
    if (!r) return;
    openProduct(r.p.id, r.cid);
    setValue("");
    requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur());
  };

  return (
    <div
      ref={wrap}
      className="relative"
      onKeyDown={(e) => {
        if (!show) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const d = e.key === "ArrowDown" ? 1 : -1;
          setActive((a) => (a + d + results.length) % Math.max(1, results.length));
        } else if (e.key === "Enter") {
          e.preventDefault();
          choose(active);
        } else if (e.key === "Escape") {
          setValue("");
        }
      }}
    >
      <GooeyInput
        placeholder={narrow ? "Buscar" : "Buscar..."}
        value={value}
        onValueChange={setValue}
        onOpenChange={onOpen}
        collapsedWidth={narrow ? 120 : 124}
        expandedWidth={narrow ? 150 : 232}
        expandedOffset={narrow ? 46 : 50}
        classNames={{ trigger: "font-bold", input: "font-semibold" }}
      />
      <span className="sr-only" role="status" aria-live="polite">
        {show ? (results.length ? `${results.length} resultados` : "Sin resultados") : ""}
      </span>
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="glass fixed inset-x-0 top-[76px] z-50 rounded-[24px] p-2 sm:absolute sm:inset-x-auto sm:top-[calc(100%+12px)] sm:right-0 sm:w-[380px]"
            style={{ background: "color-mix(in oklab, var(--color-surface) 88%, transparent)" }}
            onPointerDown={(e) => e.preventDefault()}
          >
            {results.length === 0 ? (
              <p className="px-4 py-5 text-center text-[14px] text-muted">
                Sin resultados para “{value.trim()}”. Prueba con “running”, “mujer” o un color.
              </p>
            ) : (
              <ul role="listbox" aria-label="Resultados de búsqueda">
                {results.map((r, i) => {
                  const c = r.p.colors.find((x) => x.id === r.cid)!;
                  return (
                    <li key={r.p.id} role="option" aria-selected={i === active}>
                      <button
                        type="button"
                        tabIndex={-1}
                        onPointerEnter={() => setActive(i)}
                        onClick={() => choose(i)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-[18px] p-2 text-left transition-colors",
                          i === active && "bg-surface/80",
                        )}
                      >
                        <span className="grid h-12 w-20 shrink-0 place-items-center rounded-[14px] bg-canvas">
                          <img src={src(r.p.id, r.cid, "side", "xs")} alt="" width={72} height={34} className="h-auto w-[72px]" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-extrabold">{r.p.name}</span>
                          <span className="block truncate text-[13px] text-muted">
                            {r.p.sub} · {c.name}
                          </span>
                        </span>
                        <span className="tnum text-[14px] font-bold">{money(r.p.price)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Nav() {
  const gender = useStore((s) => s.gender);
  const favs = useStore((s) => s.favs.length);
  const items = useStore((s) => totals(s.bag).items);
  const bump = useStore((s) => s.bump);
  const theme = useStore((s) => s.theme);
  const [searching, setSearching] = useState(false);

  const links = [
    { href: "#hombre", label: "Hombre", on: gender === "hombre" },
    { href: "#mujer", label: "Mujer", on: gender === "mujer" },
    { href: "#catalogo", label: "Catálogo", on: false },
  ];

  return (
    <header className="sticky top-0 z-30 px-3 pt-3">
      <nav
        aria-label="Principal"
        className="glass mx-auto flex h-16 max-w-[1480px] items-center gap-1 rounded-full pr-2 pl-5 sm:gap-2"
      >
        <a href="#inicio" className={cn("mr-2 text-[24px] leading-none font-black tracking-[-0.04em]", searching && "max-sm:hidden")} aria-label="Sole, inicio">
          sole<span className="text-muted">.</span>
        </a>
        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                aria-current={l.on ? "true" : undefined}
                className={cn(
                  "relative block rounded-full px-4 py-2.5 text-[15px] font-bold text-ink-2 transition-colors hover:text-ink",
                  l.on && "text-ink",
                )}
              >
                {l.on && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-surface"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <Search onOpen={setSearching} />
          <IconButton
            label={theme === "dark" ? "Usar tema claro" : "Usar tema oscuro"}
            className="hidden sm:grid"
            onClick={() => setState({ theme: theme === "dark" ? "light" : "dark" })}
          >
            {theme === "dark" ? <IconSun size={21} stroke={1.7} /> : <IconMoon size={21} stroke={1.7} />}
          </IconButton>
          <a
            href="#favoritos"
            aria-label={`Favoritos, ${favs}`}
            title="Favoritos"
            className="relative grid size-11 place-items-center rounded-full transition-colors hover:bg-hover"
          >
            <IconHeart size={22} stroke={1.7} />
            <CountBadge n={favs} />
          </a>
          <a
            href="#bolsa"
            id="bagBtn"
            aria-label={`Bolsa, ${items} ${items === 1 ? "par" : "pares"}`}
            title="Bolsa"
            className="relative grid size-11 place-items-center rounded-full transition-colors hover:bg-hover"
          >
            <IconShoppingBag size={22} stroke={1.7} />
            <CountBadge n={items} pulse={bump} />
          </a>
        </div>
      </nav>
    </header>
  );
}
