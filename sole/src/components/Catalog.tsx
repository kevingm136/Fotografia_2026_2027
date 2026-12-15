import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { IconAdjustmentsHorizontal, IconHeart, IconHeartFilled, IconStarFilled, IconX } from "@tabler/icons-react";
import HoloCard, { type HoloPreset } from "@/components/HoloCard/HoloCard";
import { CATEGORIES, FAMILIES, GENDERS, GENDER_LABEL, PRODUCTS, SIZES, type CategoryId, type FamilyId, type Product } from "@/data";
import { money, plural, src } from "@/lib/format";
import { setState, toast, toggleFav, useStore, type GenderFilter } from "@/lib/store";
import { cn } from "@/lib/utils";

const PRESET: Record<CategoryId, HoloPreset> = { running: "bursts", urbano: "rainbow", clasicos: "gold", trail: "shards" };
const ALL_SIZES = [...new Set(Object.values(SIZES).flat())].sort((a, b) => a - b);
const PRICE_MIN = 240000;
const PRICE_MAX = 580000;

type Sort = "destacados" | "precio-asc" | "precio-desc" | "calificacion";
interface Filters {
  maxPrice: number;
  families: FamilyId[];
  size: number | null;
}
const NO_FILTERS: Filters = { maxPrice: PRICE_MAX, families: [], size: null };

function ProductCard({ p, onFamily }: { p: Product; onFamily: FamilyId[] }) {
  const firstMatch = p.colors.find((c) => onFamily.includes(c.family))?.id;
  const [picked, setPicked] = useState<string | null>(null);
  const cid = picked ?? firstMatch ?? p.colors[0].id;
  const color = p.colors.find((c) => c.id === cid)!;
  const fav = useStore((s) => s.favs.includes(`${p.id}/${cid}`));

  return (
    <article className="reveal group/card flex flex-col">
      <a
        href={`#${p.id}`}
        data-cid={cid}
        aria-label={`${p.name}, ${color.name}. ${money(p.price)}. Ver detalles`}
        className="relative block rounded-[24px] [perspective:1100px]"
      >
        <HoloCard
          image={src(p.id, cid, "card")}
          alt={`${p.name} en ${color.name}`}
          preset={PRESET[p.category]}
          intensity={0.5}
          edgeSparkle={0.7}
          frame={3}
          glare={0.45}
          radius={24}
          width={420}
          tiltMax={12}
          idle={false}
          style={{ width: "100%" }}
        />
        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-white/80 px-3 py-1 text-[12px] font-extrabold text-[#171717] backdrop-blur-md">
          {p.tag}
        </span>
      </a>
      <div className="mt-3 flex items-start gap-2 px-1">
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-[18px] leading-tight font-extrabold tracking-[-0.01em]">{p.name}</h4>
          <p className="truncate text-[14px] text-muted">
            {p.sub} · {GENDER_LABEL[p.gender]}
          </p>
        </div>
        <p className="tnum pt-0.5 text-[16px] font-extrabold">{money(p.price)}</p>
      </div>
      <div className="mt-2 flex items-center gap-2 px-1">
        <div className="flex items-center gap-1" role="radiogroup" aria-label={`Color de ${p.name}`}>
          {p.colors.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={c.id === cid}
              aria-label={c.name}
              title={c.name}
              onClick={() => setPicked(c.id)}
              className="grid size-8 place-items-center rounded-full"
            >
              <span
                className={cn(
                  "block size-5 rounded-full ring-1 ring-black/10 transition-[box-shadow,transform] duration-200",
                  c.id === cid ? "scale-110 shadow-[0_0_0_2px_var(--color-canvas),0_0_0_3.5px_var(--color-ink)]" : "hover:scale-110",
                )}
                style={{ background: c.swatch }}
              />
            </button>
          ))}
        </div>
        <span className="ml-1 hidden items-center gap-1 text-[13px] font-bold text-muted sm:flex">
          <IconStarFilled size={13} className="text-ink" aria-hidden="true" />
          <span className="tnum text-ink">{p.rating.toFixed(1)}</span>
          <span className="tnum">({p.count})</span>
        </span>
        <motion.button
          type="button"
          whileTap={{ scale: 0.8 }}
          aria-pressed={fav}
          aria-label={fav ? `Quitar ${p.name} ${color.name} de favoritos` : `Guardar ${p.name} ${color.name} en favoritos`}
          onClick={() => toast(toggleFav(p.id, cid) ? `${p.name} guardado en favoritos` : `${p.name} quitado de favoritos`)}
          className="ml-auto grid size-10 place-items-center rounded-full transition-colors hover:bg-hover"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={String(fav)}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
              className="grid"
            >
              {fav ? <IconHeartFilled size={21} /> : <IconHeart size={21} stroke={1.7} />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
    </article>
  );
}

function GenderSwitch({ value }: { value: GenderFilter }) {
  return (
    <div role="radiogroup" aria-label="Género" className="flex rounded-full bg-surface p-1">
      {GENDERS.map((g) => (
        <button
          key={g.id}
          type="button"
          role="radio"
          aria-checked={value === g.id}
          onClick={() => setState({ gender: g.id })}
          className={cn(
            "relative h-10 rounded-full px-5 text-[14px] font-extrabold transition-colors",
            value === g.id ? "text-canvas" : "text-ink-2 hover:text-ink",
          )}
        >
          {value === g.id && (
            <motion.span
              layoutId="gender-pill"
              className="absolute inset-0 rounded-full bg-ink"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            />
          )}
          <span className="relative">{g.label}</span>
        </button>
      ))}
    </div>
  );
}

function FilterPopover({
  filters,
  setFilters,
  count,
}: {
  filters: Filters;
  setFilters: (f: Filters) => void;
  count: number;
}) {
  const active = (filters.maxPrice < PRICE_MAX ? 1 : 0) + filters.families.length + (filters.size ? 1 : 0);
  return (
    <>
      <button
        type="button"
        popoverTarget="filtros"
        className="relative flex h-12 items-center gap-2 rounded-full bg-surface px-5 text-[14px] font-extrabold transition-colors hover:bg-hover [anchor-name:--filtros]"
      >
        <IconAdjustmentsHorizontal size={19} stroke={1.8} />
        Filtros
        {active > 0 && (
          <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-[11px] text-canvas">{active}</span>
        )}
      </button>
      <div
        id="filtros"
        popover="auto"
        aria-label="Filtros"
        className="filters-pop glass w-[min(360px,calc(100vw-24px))] rounded-[28px] p-5 text-ink"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[18px] font-black">Filtros</h3>
          <button
            type="button"
            popoverTarget="filtros"
            popoverTargetAction="hide"
            aria-label="Cerrar filtros"
            className="grid size-10 place-items-center rounded-full hover:bg-surface/70"
          >
            <IconX size={19} stroke={1.8} />
          </button>
        </div>
        <label className="block">
          <span className="flex items-baseline justify-between text-[14px] font-extrabold">
            Precio máximo
            <span className="tnum text-[14px] font-bold text-muted">
              {filters.maxPrice >= PRICE_MAX ? "Cualquier precio" : money(filters.maxPrice)}
            </span>
          </span>
          <input
            type="range"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={10000}
            value={filters.maxPrice}
            onChange={(e) => setFilters({ ...filters, maxPrice: Number(e.target.value) })}
            className="mt-2 h-8 w-full accent-[var(--color-ink)]"
          />
        </label>
        <fieldset className="mt-4">
          <legend className="mb-2 text-[14px] font-extrabold">Color</legend>
          <div className="flex flex-wrap gap-1.5">
            {FAMILIES.map((f) => {
              const on = filters.families.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setFilters({ ...filters, families: on ? filters.families.filter((x) => x !== f.id) : [...filters.families, f.id] })
                  }
                  className={cn(
                    "flex h-10 items-center gap-2 rounded-full pr-4 pl-2 text-[13px] font-bold transition-colors",
                    on ? "bg-ink text-canvas" : "bg-surface/80 hover:bg-surface",
                  )}
                >
                  <span className="size-5 rounded-full ring-1 ring-black/10" style={{ background: f.swatch }} />
                  {f.label}
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset className="mt-4">
          <legend className="mb-2 text-[14px] font-extrabold">Talla (EU)</legend>
          <div className="grid grid-cols-6 gap-1.5">
            {ALL_SIZES.map((s) => {
              const on = filters.size === s;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilters({ ...filters, size: on ? null : s })}
                  className={cn(
                    "tnum h-10 rounded-[14px] text-[14px] font-bold transition-colors",
                    on ? "bg-ink text-canvas" : "bg-surface/80 hover:bg-surface",
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => setFilters(NO_FILTERS)}
            className="h-12 flex-1 rounded-full bg-surface/80 text-[14px] font-extrabold hover:bg-surface"
          >
            Limpiar
          </button>
          <button
            type="button"
            popoverTarget="filtros"
            popoverTargetAction="hide"
            className="h-12 flex-[1.4] rounded-full bg-ink text-[14px] font-extrabold text-canvas"
          >
            Ver {plural(count, "modelo", "modelos")}
          </button>
        </div>
      </div>
    </>
  );
}

export function Catalog() {
  const gender = useStore((s) => s.gender);
  const [sort, setSort] = useState<Sort>("destacados");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);

  const visible = useMemo(() => {
    const ok = (p: Product) =>
      (gender === "todo" || p.gender === gender || p.gender === "unisex") &&
      p.price <= filters.maxPrice &&
      (!filters.families.length || p.colors.some((c) => filters.families.includes(c.family))) &&
      (!filters.size || SIZES[p.gender].includes(filters.size));
    const list = PRODUCTS.filter(ok);
    if (sort === "precio-asc") list.sort((a, b) => a.price - b.price);
    if (sort === "precio-desc") list.sort((a, b) => b.price - a.price);
    if (sort === "calificacion") list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [gender, sort, filters]);

  const order = new Map(visible.map((p, i) => [p.id, i]));
  const title = gender === "hombre" ? "Hombre" : gender === "mujer" ? "Mujer" : "Todo el catálogo";

  return (
    <section id="catalogo" aria-labelledby="catTitle" className="mx-auto max-w-[1480px] px-3 pt-14 pb-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-extrabold tracking-[0.08em] text-muted uppercase">Catálogo</p>
          <h2 id="catTitle" className="text-[36px] leading-none font-black tracking-[-0.035em] sm:text-[48px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={title}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="inline-block"
              >
                {title}
              </motion.span>
            </AnimatePresence>
          </h2>
          <p className="tnum mt-2 text-[15px] text-muted" aria-live="polite">
            {plural(visible.length, "modelo", "modelos")} · Envío gratis desde {money(500000)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <GenderSwitch value={gender} />
          <label className="relative">
            <span className="sr-only">Ordenar por</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-12 appearance-none rounded-full bg-surface pr-10 pl-5 text-[14px] font-extrabold outline-offset-2 hover:bg-hover"
            >
              <option value="destacados">Destacados</option>
              <option value="precio-asc">Menor precio</option>
              <option value="precio-desc">Mayor precio</option>
              <option value="calificacion">Mejor calificados</option>
            </select>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 fill-none stroke-current stroke-2">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </label>
          <FilterPopover filters={filters} setFilters={setFilters} count={visible.length} />
        </div>
      </div>

      <nav aria-label="Secciones" className="no-scrollbar -mx-3 mt-6 flex gap-2 overflow-x-auto px-3">
        {CATEGORIES.map((c) => {
          const n = visible.filter((p) => p.category === c.id).length;
          return (
            <a
              key={c.id}
              href={`#${c.id}`}
              aria-disabled={n === 0 || undefined}
              className={cn(
                "flex h-11 shrink-0 items-center gap-2 rounded-full border border-stone px-5 text-[14px] font-extrabold transition-colors hover:bg-surface",
                n === 0 && "pointer-events-none opacity-40",
              )}
            >
              {c.label}
              <span className="tnum text-muted">{n}</span>
            </a>
          );
        })}
      </nav>

      {visible.length === 0 && (
        <div className="mt-10 rounded-[28px] bg-surface p-10 text-center">
          <p className="text-[20px] font-black">Ningún modelo coincide</p>
          <p className="mt-1 text-muted">Prueba con otro precio, color o talla.</p>
          <button
            type="button"
            onClick={() => {
              setFilters(NO_FILTERS);
              setState({ gender: "todo" });
            }}
            className="mt-5 h-12 rounded-full bg-ink px-6 text-[14px] font-extrabold text-canvas"
          >
            Ver todo el catálogo
          </button>
        </div>
      )}

      {CATEGORIES.map((c) => {
        const items = PRODUCTS.filter((p) => p.category === c.id);
        const shown = items.filter((p) => order.has(p.id)).length;
        return (
          <section key={c.id} id={c.id} aria-labelledby={`h-${c.id}`} hidden={shown === 0} className="mt-12 scroll-mt-24">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h3 id={`h-${c.id}`} className="text-[28px] font-black tracking-[-0.03em]">
                {c.label}
                <span className="tnum ml-2 align-top text-[14px] font-extrabold text-muted">{shown}</span>
              </h3>
              <p className="max-w-[460px] text-[15px] text-muted">{c.blurb}</p>
            </div>
            {/* Las tarjetas siguen montadas aunque el filtro las oculte: así no se crean contextos WebGL nuevos */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
              {items.map((p) => (
                <div key={p.id} hidden={!order.has(p.id)} style={{ order: order.get(p.id) ?? 0 }}>
                  <ProductCard p={p} onFamily={filters.families} />
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </section>
  );
}
