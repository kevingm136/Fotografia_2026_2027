import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconBrandWhatsapp,
  IconChevronLeft,
  IconChevronRight,
  IconHeart,
  IconHeartFilled,
  IconRotate360,
  IconRuler2,
  IconShoppingBag,
  IconTruckDelivery,
  IconX,
  IconZoomIn,
} from "@tabler/icons-react";
import { Panel } from "@/components/Panel";
import { CountBadge, IconButton, Stars } from "@/components/bits";
import {
  CATEGORIES,
  FREE_SHIPPING,
  GENDER_LABEL,
  PRODUCTS,
  SIZES,
  SIZE_GUIDE,
  VIEWS,
  byId,
  type Product,
  type View,
} from "@/data";
import { money, reduced, src, totals, viewLabel } from "@/lib/format";
import { addToBag, openSheet, saved, setState, toast, toggleFav, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type Kind = "next" | "prev" | "color" | "angle" | "turn";
const variants = {
  enter: (k: Kind) =>
    k === "next" ? { opacity: 0, x: 90 } : k === "prev" ? { opacity: 0, x: -90 } : k === "turn" ? { opacity: 0 } : { opacity: 0, scale: 0.97 },
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (k: Kind) =>
    k === "next" ? { opacity: 0, x: -90 } : k === "prev" ? { opacity: 0, x: 90 } : k === "turn" ? { opacity: 0 } : { opacity: 0, scale: 1.01 },
};

/* Vuelo del tenis hasta la bolsa */
function flyToBag(from: HTMLImageElement | null, target: Element | null) {
  if (!from || !target || reduced()) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const nw = from.naturalWidth || a.width;
  const nh = from.naturalHeight || a.height;
  const s = Math.min(a.width / nw, a.height / nh);
  const w = nw * s;
  const h = nh * s;
  const left = a.left + (a.width - w) / 2;
  const top = a.top + (a.height - h) / 2;
  const clone = from.cloneNode() as HTMLImageElement;
  clone.removeAttribute("style");
  Object.assign(clone.style, {
    position: "fixed",
    left: `${left}px`,
    top: `${top}px`,
    width: `${w}px`,
    height: `${h}px`,
    zIndex: "100",
    pointerEvents: "none",
    margin: "0",
  });
  (from.closest("dialog") ?? document.body).append(clone);
  const dx = b.left + b.width / 2 - (left + w / 2);
  const dy = b.top + b.height / 2 - (top + h / 2);
  clone
    .animate(
      [
        { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 120}px) scale(0.45) rotate(-12deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.06) rotate(-24deg)`, opacity: 0.2 },
      ],
      { duration: 720, easing: "cubic-bezier(.4,.1,.3,1)" },
    )
    .finished.finally(() => clone.remove());
}

function Viewer({ p, cid, kind, imgRef }: { p: Product; cid: string; kind: Kind; imgRef: React.RefObject<HTMLImageElement | null> }) {
  const color = p.colors.find((c) => c.id === cid)!;
  const [view, setView] = useState<View>("side");
  const [turnKind, setTurnKind] = useState<Kind>(kind);
  const [macro, setMacro] = useState(false);
  const [zoom, setZoom] = useState<{ z: number; tx: number; ty: number } | null>(null);
  const [zoomAnim, setZoomAnim] = useState(false);
  const [detail, setDetail] = useState<{ title: string; text: string } | null>(null);
  const [full, setFull] = useState(false);
  const [hintSeen, setHintSeen] = useState(() => saved.get("hint", false));
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number; ox: number; oy: number; bw: number; bh: number } | null>(null);
  const [lens, setLens] = useState<{ x: number; y: number; bx: number; by: number; bw: number; bh: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; sx: number; sy: number; acc: number; moved: boolean; id: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const dims = p.dims[view];

  /* Al cambiar de modelo o color, volver a la vista lateral sin zoom */
  useEffect(() => {
    setZoom(null);
    setDetail(null);
    setTurnKind(kind);
  }, [p.id, cid, kind]);
  useEffect(() => setView("side"), [p.id]);

  const measure = useCallback(() => {
    const img = imgRef.current;
    if (!img) return setRect(null);
    const bw = img.clientWidth;
    const bh = img.clientHeight;
    const [nw, nh] = p.dims[view];
    const s = Math.min(bw / nw, bh / nh);
    const w = nw * s;
    const h = nh * s;
    setRect({ x: img.offsetLeft + (bw - w) / 2, y: img.offsetTop + (bh - h) / 2, w, h, ox: (bw - w) / 2, oy: (bh - h) / 2, bw, bh });
  }, [imgRef, p, view]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(() => {
      measure();
      setZoom(null);
    });
    if (stage.current) ro.observe(stage.current);
    return () => ro.disconnect();
  }, [measure]);

  const seen = () => {
    if (!hintSeen) {
      setHintSeen(true);
      saved.set("hint", true);
    }
  };

  const go = (v: View, k: Kind) => {
    if (v === view) return;
    setZoom(null);
    setDetail(null);
    setTurnKind(k);
    setView(v);
    seen();
  };
  const stepView = (d: number, k: Kind) => {
    const i = VIEWS.findIndex((v) => v.id === view);
    go(VIEWS[(i + d + VIEWS.length) % VIEWS.length].id, k);
  };

  const clampZoom = (z: number, tx: number, ty: number) => {
    if (!rect) return { z, tx, ty };
    const fit = (t: number, o: number, size: number, box: number) =>
      size * z <= box ? (box - (2 * o + size) * z) / 2 : Math.min(-o * z, Math.max(box - (o + size) * z, t));
    return { z, tx: fit(tx, rect.ox, rect.w, rect.bw), ty: fit(ty, rect.oy, rect.h, rect.bh) };
  };
  const zoomAt = (px: number, py: number, z = 2.4) => {
    const img = imgRef.current;
    if (!img) return;
    const ix = px - img.offsetLeft;
    const iy = py - img.offsetTop;
    setZoomAnim(true);
    setLens(null);
    setZoom(clampZoom(z, img.clientWidth / 2 - ix * z, img.clientHeight / 2 - iy * z));
  };
  const resetZoom = () => {
    setZoomAnim(!reduced());
    setZoom(null);
    setDetail(null);
  };

  /* Pantalla completa, con alternativa dentro de la página si el navegador la rechaza */
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const [maxed, setMaxed] = useState(false);
  const toggleFull = async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (maxed) return setMaxed(false);
    try {
      await root.current!.requestFullscreen({ navigationUI: "hide" });
    } catch {
      setMaxed(true);
    }
    stage.current?.focus({ preventScroll: true });
  };
  const isFull = full || maxed;
  useEffect(() => {
    requestAnimationFrame(measure);
  }, [isFull, measure]);

  const inside = (px: number, py: number) => !!rect && px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  const local = (e: React.PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  const hint = macro ? "Pasa el cursor para ampliar · clic para acercar" : "Arrastra para girar";
  const showSpots = macro && view === "side" && rect;

  return (
    <div
      ref={root}
      className={cn(
        "relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[28px] bg-surface",
        maxed && "fixed inset-0 z-50 rounded-none",
        full && "rounded-none",
      )}
    >
      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-extrabold">{p.name}</p>
          <p className="truncate text-[13px] text-muted">
            {color.name} · {viewLabel(view)}
          </p>
        </div>
        <div className="flex gap-1">
          <IconButton
            label={macro ? "Salir del modo detalle" : "Ver detalles de cerca"}
            aria-pressed={macro}
            onClick={() => {
              setMacro((m) => !m);
              setLens(null);
              if (macro) resetZoom();
            }}
            className={cn(macro && "bg-ink text-canvas hover:bg-ink")}
          >
            <IconZoomIn size={20} stroke={1.7} />
          </IconButton>
          <IconButton label={isFull ? "Salir de pantalla completa" : "Pantalla completa"} aria-pressed={isFull} onClick={toggleFull}>
            {isFull ? <IconArrowsMinimize size={20} stroke={1.7} /> : <IconArrowsMaximize size={20} stroke={1.7} />}
          </IconButton>
        </div>
      </div>

      <div
        ref={stage}
        tabIndex={0}
        role="group"
        aria-roledescription="visor 360"
        aria-label={`${p.name} en ${color.name}, vista ${viewLabel(view).toLowerCase()}. Usa las flechas para girar.`}
        className={cn(
          "relative min-h-[240px] flex-1 touch-pan-y select-none",
          macro ? (zoom ? "cursor-zoom-out" : "cursor-zoom-in") : dragging ? "cursor-grabbing" : "cursor-grab",
          zoomAnim && "zooming",
        )}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            stepView(e.key === "ArrowRight" ? 1 : -1, "angle");
          } else if (e.key === "Escape" && maxed) {
            e.preventDefault();
            e.stopPropagation();
            setMaxed(false);
          }
        }}
        onPointerDown={(e) => {
          if (e.button !== 0 || (e.target as HTMLElement).closest("[data-spot]")) return;
          drag.current = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, acc: 0, moved: false, id: e.pointerId };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (macro && !zoom && e.pointerType === "mouse") {
            const [px, py] = local(e);
            if (inside(px, py) && rect) {
              const Z = 2.2;
              setLens({ x: px, y: py, bw: rect.w * Z, bh: rect.h * Z, bx: 100 - (px - rect.x) * Z, by: 100 - (py - rect.y) * Z });
            } else setLens(null);
          }
          const d = drag.current;
          if (!d || e.pointerId !== d.id) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          d.x = e.clientX;
          d.y = e.clientY;
          if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) d.moved = true;
          if (!d.moved) return;
          if (zoom) {
            setZoomAnim(false);
            setZoom((z) => (z ? clampZoom(z.z, z.tx + dx, z.ty + dy) : z));
            return;
          }
          if (macro) return;
          setDragging(true);
          d.acc += dx;
          const stepPx = Math.max(36, (stage.current?.clientWidth ?? 600) / 12);
          if (Math.abs(d.acc) >= stepPx) {
            stepView(d.acc < 0 ? 1 : -1, "turn");
            d.acc = 0;
          }
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || e.pointerId !== d.id) return;
          drag.current = null;
          setDragging(false);
          if (d.moved) return;
          if (zoom) resetZoom();
          else if (macro) {
            const [px, py] = local(e);
            if (inside(px, py)) zoomAt(px, py);
          }
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
        onPointerLeave={() => setLens(null)}
      >
        <AnimatePresence initial={false} custom={turnKind}>
          <motion.div
            key={`${p.id}/${cid}/${view}`}
            custom={turnKind}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={
              turnKind === "turn"
                ? { duration: 0.12 }
                : turnKind === "next" || turnKind === "prev"
                  ? { type: "spring", stiffness: 260, damping: 30 }
                  : { duration: 0.28, ease: [0.22, 0.8, 0.2, 1] }
            }
            className="absolute inset-0 px-4 pb-2 sm:px-8"
          >
            <img
              ref={(el) => {
                if (el) imgRef.current = el;
              }}
              src={src(p.id, cid, view)}
              alt=""
              width={dims[0]}
              height={dims[1]}
              draggable={false}
              decoding="async"
              onLoad={measure}
              className="stage-img"
              style={{ transform: zoom ? `translate(${zoom.tx}px, ${zoom.ty}px) scale(${zoom.z})` : undefined }}
            />
          </motion.div>
        </AnimatePresence>

        {showSpots &&
          !zoom &&
          p.hotspots.map((h, i) => (
            <button
              key={i}
              type="button"
              data-spot
              aria-label={`${h.title}: ${h.text}`}
              onClick={(e) => {
                const b = e.currentTarget;
                zoomAt(b.offsetLeft + b.offsetWidth / 2, b.offsetTop + b.offsetHeight / 2, 2.6);
                setDetail({ title: h.title, text: h.text });
              }}
              className="hotspot-dot absolute z-10 -mt-[18px] -ml-[18px] grid size-9 place-items-center rounded-full text-ink"
              style={{ left: rect!.x + (h.x / 100) * rect!.w, top: rect!.y + (h.y / 100) * rect!.h }}
            >
              <span className="block size-3.5 rounded-full bg-ink shadow-[0_0_0_4px_rgb(255_255_255/0.9)]" />
            </button>
          ))}

        {lens && (
          <div
            className="lens z-20"
            style={{
              left: lens.x,
              top: lens.y,
              backgroundImage: `url("${src(p.id, cid, view)}")`,
              backgroundSize: `${lens.bw}px ${lens.bh}px`,
              backgroundPosition: `${lens.bx}px ${lens.by}px`,
            }}
          />
        )}

        <AnimatePresence>
          {detail && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="glass absolute bottom-3 left-3 z-20 flex max-w-[320px] items-start gap-3 rounded-[22px] p-4"
            >
              <div>
                <p className="text-[15px] font-extrabold">{detail.title}</p>
                <p className="text-[14px] text-ink-2">{detail.text}</p>
              </div>
              <button type="button" aria-label="Cerrar detalle" onClick={resetZoom} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface/70">
                <IconX size={17} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {(macro || !hintSeen) && !zoom && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass pointer-events-none absolute top-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold whitespace-nowrap"
            >
              {!macro && <IconRotate360 size={17} stroke={1.8} />}
              {hint}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div role="radiogroup" aria-label="Ángulo" className="flex justify-center gap-2 p-3 sm:p-4">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="radio"
            aria-checked={view === v.id}
            aria-label={v.label}
            title={v.label}
            onClick={() => go(v.id, "angle")}
            className={cn(
              "grid h-14 w-[72px] place-items-center rounded-[16px] bg-canvas p-1.5 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 sm:h-16 sm:w-[84px]",
              view === v.id && "shadow-[0_0_0_2px_var(--color-ink)]",
            )}
          >
            <img src={src(p.id, cid, v.id, "xs")} alt="" className="max-h-full w-auto object-contain" draggable={false} />
          </button>
        ))}
      </div>
    </div>
  );
}

function Info({ p, cid, onColor, imgRef }: { p: Product; cid: string; onColor: (c: string) => void; imgRef: React.RefObject<HTMLImageElement | null> }) {
  const color = p.colors.find((c) => c.id === cid)!;
  const sizes = SIZES[p.gender];
  const [size, setSize] = useState<number | null>(null);
  const [warn, setWarn] = useState(false);
  const [shake, setShake] = useState(0);
  const fav = useStore((s) => s.favs.includes(`${p.id}/${cid}`));
  const cat = CATEGORIES.find((c) => c.id === p.category)!;
  const out = (s: number) => (p.soldOut[cid] ?? []).includes(s);

  useEffect(() => {
    setSize(null);
    setWarn(false);
  }, [p.id]);
  useEffect(() => {
    if (size && out(size)) setSize(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid]);

  const add = () => {
    if (!size) {
      setWarn(true);
      setShake((n) => n + 1);
      return;
    }
    addToBag(p.id, cid, size);
    flyToBag(imgRef.current, document.getElementById("panelBag"));
    toast(`${p.name} talla ${size} agregado a tu bolsa`);
  };

  return (
    <div className="flex flex-col gap-5 p-5 sm:p-6">
      <div>
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-extrabold tracking-[0.06em] uppercase">
          <span className="text-muted">
            {cat.label} · {GENDER_LABEL[p.gender]}
          </span>
          <span className="rounded-full bg-canvas px-2.5 py-1 tracking-normal normal-case">{p.tag}</span>
        </div>
        <h2 className="mt-2 text-[40px] leading-[0.95] font-black tracking-[-0.04em] sm:text-[46px]">{p.name}</h2>
        <p className="mt-1 text-[15px] text-muted">{p.sub}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="tnum text-[24px] font-black">{money(p.price)}</p>
          <button
            type="button"
            onClick={() => openSheet("reviews", { reviewsFor: p.id })}
            aria-label={`Calificación ${p.rating.toFixed(1)} de 5, ${p.count} reseñas. Ver reseñas`}
            className="flex items-center gap-2 rounded-full py-1 text-[14px] font-bold hover:underline"
          >
            <Stars rating={p.rating} />
            <span className="tnum">{p.rating.toFixed(1)}</span>
            <span className="tnum text-muted">({p.count} reseñas)</span>
          </button>
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{p.desc}</p>
      </div>

      <fieldset>
        <legend className="mb-2 flex w-full justify-between text-[14px] font-extrabold">
          Color <span className="font-bold text-muted">{color.name}</span>
        </legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Color">
          {p.colors.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={c.id === cid}
              aria-label={c.name}
              title={c.name}
              onClick={() => onColor(c.id)}
              className={cn(
                "grid h-16 place-items-center rounded-[18px] bg-canvas p-2 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5",
                c.id === cid && "shadow-[0_0_0_2px_var(--color-ink)]",
              )}
            >
              <img src={src(p.id, c.id, "side", "xs")} alt="" className="max-h-full w-auto" draggable={false} />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset key={shake} className={cn(shake > 0 && "shake")}>
        <legend className="mb-2 flex w-full items-center justify-between text-[14px] font-extrabold">
          Talla (EU)
          <a href="#guia-tallas" onClick={(e) => { e.preventDefault(); document.getElementById("guia-tallas")?.setAttribute("open", ""); document.getElementById("guia-tallas")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }} className="flex items-center gap-1 text-[13px] font-bold text-muted underline-offset-2 hover:underline">
            <IconRuler2 size={16} stroke={1.7} /> Guía de tallas
          </a>
        </legend>
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6">
          {sizes.map((s) => {
            const sold = out(s);
            return (
              <button
                key={s}
                type="button"
                disabled={sold}
                aria-pressed={size === s}
                aria-label={sold ? `Talla ${s}, agotada` : `Talla ${s}`}
                onClick={() => {
                  setSize(s);
                  setWarn(false);
                }}
                className={cn(
                  "tnum h-11 rounded-[14px] text-[15px] font-bold transition-[background-color,color,transform] duration-150 active:scale-95",
                  size === s ? "bg-ink text-canvas" : "bg-canvas hover:bg-stone",
                  sold && "cursor-not-allowed text-faint line-through hover:bg-canvas",
                )}
              >
                {s}
              </button>
            );
          })}
        </div>
        <p className={cn("mt-2 min-h-5 text-[13px] font-semibold", warn ? "text-[#b4232c] dark:text-[#ff8a8a]" : "text-muted")} aria-live="polite">
          {warn ? "Elige tu talla para continuar." : size ? `Talla ${size} disponible. Llega en 1 a 3 días hábiles.` : ""}
        </p>
      </fieldset>

      <div className="sticky bottom-0 -mx-5 flex gap-2 bg-surface px-5 pt-1 pb-1 sm:static sm:mx-0 sm:px-0">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={add}
          className="flex h-14 flex-1 items-center justify-between rounded-full bg-ink pr-6 pl-6 text-[16px] font-extrabold text-canvas transition-opacity hover:opacity-90"
        >
          <span className="flex items-center gap-2">
            <IconShoppingBag size={20} stroke={1.8} /> Agregar a la bolsa
          </span>
          <span className="tnum font-bold opacity-75">{money(p.price)}</span>
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          aria-pressed={fav}
          aria-label={fav ? "Quitar de favoritos" : "Guardar en favoritos"}
          onClick={() => toast(toggleFav(p.id, cid) ? "Guardado en favoritos" : "Quitado de favoritos")}
          className="grid size-14 shrink-0 place-items-center rounded-full bg-canvas transition-colors hover:bg-stone"
        >
          {fav ? <IconHeartFilled size={22} /> : <IconHeart size={22} stroke={1.7} />}
        </motion.button>
      </div>

      <div className="flex flex-col gap-2 text-[14px] text-ink-2">
        <p className="flex items-center gap-2">
          <IconTruckDelivery size={19} stroke={1.6} /> Envío gratis en compras desde {money(FREE_SHIPPING)} · Cambios gratis por 30 días
        </p>
        <a
          href="#contacto"
          data-text={`¡Hola Sole! Quiero más información sobre ${p.name} en color ${color.name}.`}
          className="flex w-fit items-center gap-2 font-bold text-ink underline-offset-2 hover:underline"
        >
          <IconBrandWhatsapp size={19} stroke={1.7} className="text-wa" /> Preguntar por este modelo
        </a>
      </div>

      <div className="divide-y divide-stone border-y border-stone">
        <details className="group" open>
          <summary className="flex h-12 cursor-pointer list-none items-center justify-between text-[15px] font-extrabold">
            Especificaciones <span className="text-[20px] transition-transform group-open:rotate-45">+</span>
          </summary>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 pb-4 text-[14px]">
            {p.specs.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="tnum">{v}</dd>
              </div>
            ))}
          </dl>
        </details>
        <details id="guia-tallas" className="group">
          <summary className="flex h-12 cursor-pointer list-none items-center justify-between text-[15px] font-extrabold">
            Guía de tallas <span className="text-[20px] transition-transform group-open:rotate-45">+</span>
          </summary>
          <table className="tnum mb-4 w-full text-left text-[14px]">
            <thead className="text-muted">
              <tr>
                <th className="py-1 font-bold">EU</th>
                <th className="font-bold">US Hombre</th>
                <th className="font-bold">US Mujer</th>
                <th className="font-bold">cm</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_GUIDE.filter(([eu]) => sizes.includes(eu)).map(([eu, h, m, cm]) => (
                <tr key={eu} className="border-t border-stone/70">
                  <td className="py-1 font-bold">{eu}</td>
                  <td>{h}</td>
                  <td>{m}</td>
                  <td>{cm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </div>
  );
}

export function ProductPanel() {
  const product = useStore((s) => s.product);
  const gender = useStore((s) => s.gender);
  const items = useStore((s) => totals(s.bag).items);
  const bump = useStore((s) => s.bump);
  const [kind, setKind] = useState<Kind>("color");
  const imgRef = useRef<HTMLImageElement | null>(null);
  const last = useRef(product);
  if (product) last.current = product;
  const shown = product ?? last.current;
  const p = shown ? byId(shown.pid) : undefined;

  const list = PRODUCTS.filter((x) => gender === "todo" || x.gender === gender || x.gender === "unisex");
  const ring = list.some((x) => x.id === p?.id) ? list : PRODUCTS;

  const move = (d: number) => {
    if (!p) return;
    const i = ring.findIndex((x) => x.id === p.id);
    const next = ring[(i + d + ring.length) % ring.length];
    setKind(d > 0 ? "next" : "prev");
    setState({ product: { pid: next.id, cid: next.colors[0].id } });
  };
  const setColor = (cid: string) => {
    if (!p) return;
    setKind("color");
    setState({ product: { pid: p.id, cid } });
  };

  return (
    <Panel
      open={!!product}
      onClose={() => setState({ product: null })}
      label={p ? `${p.name}, detalles del producto` : "Producto"}
      className="inset-0 h-dvh w-full overflow-y-auto bg-canvas sm:inset-2.5 sm:h-[calc(100dvh-20px)] sm:w-[calc(100vw-20px)] sm:rounded-[32px] lg:overflow-hidden"
    >
      {p && shown && (
        <div className="flex min-h-full flex-col gap-2.5 p-2.5 lg:h-full">
          <header className="flex h-14 shrink-0 items-center gap-2 px-1">
            <IconButton label="Cerrar" autoFocus onClick={() => setState({ product: null })} className="bg-surface">
              <IconX size={20} stroke={1.8} />
            </IconButton>
            <p className="ml-1 hidden text-[14px] font-bold text-muted sm:block">
              Sole / {CATEGORIES.find((c) => c.id === p.category)!.label} / <span className="text-ink">{p.name}</span>
            </p>
            <div className="ml-auto flex items-center gap-1.5">
              <IconButton label="Modelo anterior" onClick={() => move(-1)} className="bg-surface">
                <IconChevronLeft size={20} stroke={1.8} />
              </IconButton>
              <span className="tnum w-12 text-center text-[13px] font-bold text-muted">
                {ring.findIndex((x) => x.id === p.id) + 1}/{ring.length}
              </span>
              <IconButton label="Modelo siguiente" onClick={() => move(1)} className="bg-surface">
                <IconChevronRight size={20} stroke={1.8} />
              </IconButton>
              <IconButton id="panelBag" label={`Ver bolsa, ${items} pares`} onClick={() => openSheet("bag")} className="ml-1 bg-surface">
                <IconShoppingBag size={20} stroke={1.7} />
                <CountBadge n={items} pulse={bump} />
              </IconButton>
            </div>
          </header>
          <div className="grid min-h-0 flex-1 gap-2.5 lg:grid-cols-[minmax(360px,420px)_minmax(0,1fr)]">
            <div className="order-2 min-h-0 overflow-y-auto rounded-[28px] bg-surface lg:order-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.22, 0.8, 0.2, 1] }}
                >
                  <Info p={p} cid={shown.cid} onColor={setColor} imgRef={imgRef} />
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="order-1 flex h-[min(72vh,560px)] min-h-0 flex-col lg:order-2 lg:h-auto">
              <Viewer p={p} cid={shown.cid} kind={kind} imgRef={imgRef} />
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
