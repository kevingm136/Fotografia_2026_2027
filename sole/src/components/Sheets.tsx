import { useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { IconBrandWhatsapp, IconMinus, IconPlus, IconTrash } from "@tabler/icons-react";
import { Panel } from "@/components/Panel";
import { CloseButton, Stars } from "@/components/bits";
import { Button as StatefulButton } from "@/components/ui/stateful-button";
import { FREE_SHIPPING, REVIEWS, byId } from "@/data";
import { money, orderMessage, plural, src, totals, waLink } from "@/lib/format";
import { getState, openProduct, setQty, setState, toggleFav, useStore, type Sheet } from "@/lib/store";
import { cn } from "@/lib/utils";

function SideSheet({ id, title, sub, children, foot }: { id: Exclude<Sheet, null>; title: string; sub?: string; children: ReactNode; foot?: ReactNode }) {
  const open = useStore((s) => s.sheet === id);
  const close = () => setState((s) => (s.sheet === id ? { sheet: null } : {}));
  return (
    <Panel
      open={open}
      onClose={close}
      label={title}
      style={{ background: "color-mix(in oklab, var(--color-canvas) 86%, transparent)" }}
      className="sheet-right glass inset-y-2.5 right-2.5 left-auto h-[calc(100dvh-20px)] w-[min(460px,calc(100vw-20px))] overflow-hidden rounded-[30px] text-ink"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between gap-3 px-6 pt-5 pb-3">
          <div>
            <h2 className="text-[24px] font-black tracking-[-0.02em]">{title}</h2>
            {sub && <p className="tnum text-[14px] text-muted">{sub}</p>}
          </div>
          <CloseButton onClick={close} />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
        {foot && <div className="border-t border-stone/70 px-6 pt-4 pb-5">{foot}</div>}
      </div>
    </Panel>
  );
}

function Empty({ title, text, cta }: { title: string; text: string; cta: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-[20px] font-black">{title}</p>
      <p className="mt-1 max-w-[280px] text-muted">{text}</p>
      <button
        type="button"
        onClick={() => {
          setState({ sheet: null, product: null });
          document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
        }}
        className="mt-5 h-12 rounded-full bg-ink px-6 text-[14px] font-extrabold text-canvas"
      >
        {cta}
      </button>
    </div>
  );
}

/* Abre WhatsApp con un enlace real (funciona aunque el navegador bloquee ventanas emergentes) */
function openWhatsApp(url: string) {
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function BagSheet() {
  const bag = useStore((s) => s.bag);
  const t = totals(bag);
  const [sent, setSent] = useState<string | null>(null);
  const missing = Math.max(0, FREE_SHIPPING - t.subtotal);

  const send = async () => {
    const url = waLink(orderMessage(getState().bag));
    await wait(900);
    openWhatsApp(url);
    setSent(url);
  };

  return (
    <SideSheet
      id="bag"
      title="Tu bolsa"
      sub={t.items ? plural(t.items, "par", "pares") : undefined}
      foot={
        bag.length > 0 && (
          <>
            <dl className="tnum grid grid-cols-[1fr_auto] gap-y-1 text-[15px]">
              <dt className="text-muted">Subtotal</dt>
              <dd>{money(t.subtotal)}</dd>
              <dt className="text-muted">Envío</dt>
              <dd>{t.shipping ? money(t.shipping) : "Gratis"}</dd>
              <dt className="pt-1 text-[17px] font-black">Total</dt>
              <dd className="pt-1 text-[17px] font-black">{money(t.total)}</dd>
            </dl>
            <StatefulButton onClick={send} className="mt-4 h-14 w-full text-[16px] font-extrabold">
              <span className="flex items-center gap-2">
                <IconBrandWhatsapp size={21} stroke={1.8} /> Enviar pedido por WhatsApp
              </span>
            </StatefulButton>
            <p className="mt-3 text-center text-[13px] text-muted">
              {sent ? (
                <>
                  ¿No se abrió WhatsApp?{" "}
                  <a href={sent} target="_blank" rel="noopener" className="font-bold text-ink underline">
                    Ábrelo aquí
                  </a>
                </>
              ) : (
                "Te llevamos a WhatsApp con tu pedido listo. Pagas contra entrega o por transferencia."
              )}
            </p>
          </>
        )
      }
    >
      {bag.length === 0 ? (
        <Empty title="Tu bolsa está vacía" text="Elige un modelo, tu color y tu talla para empezar." cta="Ver el catálogo" />
      ) : (
        <>
          <div className="mx-2 mb-3 rounded-[20px] bg-surface/70 p-4">
            <p className="text-[14px] font-bold">
              {missing ? (
                <>
                  Te faltan <span className="tnum">{money(missing)}</span> para el envío gratis
                </>
              ) : (
                "¡Tienes envío gratis!"
              )}
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone">
              <motion.div
                className="h-full rounded-full bg-ink"
                initial={false}
                animate={{ width: `${Math.min(100, (t.subtotal / FREE_SHIPPING) * 100)}%` }}
                transition={{ type: "spring", stiffness: 160, damping: 26 }}
              />
            </div>
          </div>
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {bag.map((l, i) => {
                const p = byId(l.pid)!;
                const c = p.colors.find((x) => x.id === l.cid)!;
                return (
                  <motion.li
                    key={`${l.pid}/${l.cid}/${l.size}`}
                    layout
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                    className="flex gap-3 rounded-[22px] bg-surface p-3"
                  >
                    <button
                      type="button"
                      onClick={() => openProduct(l.pid, l.cid)}
                      aria-label={`Ver ${p.name}`}
                      className="grid h-[76px] w-[104px] shrink-0 place-items-center rounded-[16px] bg-canvas p-2"
                    >
                      <img src={src(l.pid, l.cid, "side", "xs")} alt="" className="max-h-full w-auto" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-2">
                        <p className="truncate text-[15px] font-extrabold">{p.name}</p>
                        <p className="tnum text-[15px] font-extrabold">{money(p.price * l.qty)}</p>
                      </div>
                      <p className="text-[13px] text-muted">
                        {c.name} · Talla {l.size}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1">
                        <div className="flex items-center rounded-full bg-canvas">
                          <button type="button" aria-label="Quitar uno" onClick={() => setQty(i, l.qty - 1)} className="grid size-9 place-items-center rounded-full hover:bg-stone">
                            <IconMinus size={15} stroke={2} />
                          </button>
                          <span className="tnum w-6 text-center text-[14px] font-extrabold" aria-label={`Cantidad ${l.qty}`}>
                            {l.qty}
                          </span>
                          <button type="button" aria-label="Agregar uno" onClick={() => setQty(i, l.qty + 1)} className="grid size-9 place-items-center rounded-full hover:bg-stone">
                            <IconPlus size={15} stroke={2} />
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label={`Eliminar ${p.name} de la bolsa`}
                          onClick={() => setQty(i, 0)}
                          className="ml-auto grid size-9 place-items-center rounded-full text-muted hover:bg-canvas hover:text-ink"
                        >
                          <IconTrash size={17} stroke={1.7} />
                        </button>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          <p className="mt-4 px-2 text-[13px] text-muted">Tienda de muestra: los productos, precios y reseñas son ilustrativos.</p>
        </>
      )}
    </SideSheet>
  );
}

export function FavSheet() {
  const favs = useStore((s) => s.favs);
  return (
    <SideSheet id="favs" title="Favoritos" sub={favs.length ? plural(favs.length, "modelo guardado", "modelos guardados") : undefined}>
      {favs.length === 0 ? (
        <Empty title="Aún no tienes favoritos" text="Toca el corazón de un modelo para guardarlo aquí." cta="Explorar modelos" />
      ) : (
        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {favs.map((k) => {
              const [pid, cid] = k.split("/");
              const p = byId(pid)!;
              const c = p.colors.find((x) => x.id === cid)!;
              return (
                <motion.li
                  key={k}
                  layout
                  exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                  className="flex items-center gap-3 rounded-[22px] bg-surface p-3"
                >
                  <div className="grid h-[76px] w-[104px] shrink-0 place-items-center rounded-[16px] bg-canvas p-2">
                    <img src={src(pid, cid, "side", "xs")} alt="" className="max-h-full w-auto" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-extrabold">{p.name}</p>
                    <p className="text-[13px] text-muted">
                      {c.name} · <span className="tnum">{money(p.price)}</span>
                    </p>
                    <div className="mt-1.5 flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setState({ sheet: null });
                          openProduct(pid, cid);
                        }}
                        className="h-9 rounded-full bg-ink px-4 text-[13px] font-extrabold text-canvas"
                      >
                        Elegir talla
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFav(pid, cid)}
                        className="h-9 rounded-full px-3 text-[13px] font-bold text-muted hover:bg-canvas hover:text-ink"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </SideSheet>
  );
}

type RevSort = "recientes" | "altas" | "bajas";
export function ReviewsSheet() {
  const pid = useStore((s) => s.reviewsFor);
  const p = byId(pid)!;
  const [sort, setSort] = useState<RevSort>("recientes");
  const list = useMemo(() => {
    const r = [...(REVIEWS[pid] ?? [])];
    if (sort === "recientes") r.sort((a, b) => b.date.localeCompare(a.date));
    if (sort === "altas") r.sort((a, b) => b.rating - a.rating);
    if (sort === "bajas") r.sort((a, b) => a.rating - b.rating);
    return r;
  }, [pid, sort]);
  /* Distribución aproximada a partir del promedio, para el resumen */
  const dist = useMemo(() => {
    const raw = [5, 4, 3, 2, 1].map((s) => Math.exp(-Math.pow(s - p.rating, 2) * 1.4));
    const sum = raw.reduce((a, b) => a + b, 0);
    return raw.map((v) => v / sum);
  }, [p.rating]);
  const fmt = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" });

  return (
    <SideSheet id="reviews" title={`Reseñas de ${p.name}`} sub={`${p.count} reseñas verificadas`}>
      <div className="mx-2 rounded-[22px] bg-surface p-5">
        <div className="flex items-center gap-4">
          <p className="tnum text-[48px] leading-none font-black">{p.rating.toFixed(1)}</p>
          <div>
            <Stars rating={p.rating} />
            <p className="tnum text-[13px] text-muted">de 5 · {p.count} reseñas</p>
          </div>
        </div>
        <ul className="mt-4 flex flex-col gap-1.5">
          {dist.map((v, i) => (
            <li key={i} className="tnum flex items-center gap-2 text-[13px] font-bold">
              <span className="w-3">{5 - i}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                <motion.span
                  className="block h-full rounded-full bg-ink"
                  initial={{ width: 0 }}
                  animate={{ width: `${v * 100}%` }}
                  transition={{ delay: 0.1 + i * 0.05, type: "spring", stiffness: 140, damping: 22 }}
                />
              </span>
              <span className="w-9 text-right text-muted">{Math.round(v * 100)}%</span>
            </li>
          ))}
        </ul>
        <div className="mt-5">
          <p className="text-[13px] font-extrabold">¿Cómo talla?</p>
          <div className="relative mt-2 h-2 rounded-full bg-canvas">
            <motion.span
              className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink shadow-[0_0_0_3px_var(--color-surface)]"
              initial={{ left: "50%" }}
              animate={{ left: `${p.fit * 100}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[13px] text-muted">
            <span>Pequeña</span>
            <span>Exacta</span>
            <span>Grande</span>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between px-2">
        <p className="text-[14px] font-extrabold">Opiniones</p>
        <label className="text-[13px] font-bold">
          <span className="sr-only">Ordenar reseñas</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as RevSort)} className="h-10 rounded-full bg-surface px-4">
            <option value="recientes">Más recientes</option>
            <option value="altas">Mejor calificadas</option>
            <option value="bajas">Peor calificadas</option>
          </select>
        </label>
      </div>
      <ul className="mt-2 flex flex-col gap-2">
        {list.map((r) => (
          <li key={r.name + r.date} className="rounded-[22px] bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <Stars rating={r.rating} />
              <span className="text-[13px] text-muted">{fmt.format(new Date(r.date + "T12:00:00"))}</span>
            </div>
            <p className="mt-2 text-[15px] font-extrabold">{r.title}</p>
            <p className="mt-0.5 text-[14px] leading-relaxed text-ink-2">{r.text}</p>
            <p className="mt-2 text-[13px] text-muted">
              {r.name} · Compró talla {r.size}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 px-2 text-[13px] text-muted">Reseñas de muestra.</p>
    </SideSheet>
  );
}

export function ContactSheet() {
  const open = useStore((s) => s.sheet === "contact");
  const preset = useStore((s) => s.contactText);
  const close = () => setState((s) => (s.sheet === "contact" ? { sheet: null } : {}));
  const field = useRef<HTMLTextAreaElement>(null);
  const [sent, setSent] = useState<string | null>(null);

  const send = async () => {
    const text = field.current?.value.trim() || "¡Hola Sole!";
    const url = waLink(text);
    await wait(900);
    openWhatsApp(url);
    setSent(url);
  };

  return (
    <Panel
      open={open}
      onClose={() => {
        close();
        setSent(null);
      }}
      label="Escríbenos por WhatsApp"
      style={{ background: "color-mix(in oklab, var(--color-canvas) 86%, transparent)" }}
      className="glass inset-0 m-auto h-fit w-[min(440px,calc(100vw-24px))] rounded-[30px] p-6 text-ink"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full bg-wa text-white">
            <IconBrandWhatsapp size={26} stroke={1.7} />
          </span>
          <div>
            <h2 className="text-[22px] leading-tight font-black">Escríbenos</h2>
            <p className="text-[14px] text-muted">Te respondemos por WhatsApp en minutos.</p>
          </div>
        </div>
        <CloseButton onClick={close} />
      </div>
      <label className="mt-5 block">
        <span className="mb-1.5 block text-[14px] font-extrabold">Tu mensaje</span>
        <textarea
          key={preset}
          ref={field}
          defaultValue={preset || "¡Hola Sole! Quiero ayuda para elegir mis tenis."}
          rows={4}
          className="w-full resize-none rounded-[20px] bg-surface p-4 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ink"
        />
      </label>
      <div className="mt-4 flex justify-center">
        <StatefulButton onClick={send} className={cn("h-12 w-full text-[16px] font-extrabold")}>
          Enviar mensaje
        </StatefulButton>
      </div>
      <p className="mt-3 text-center text-[13px] text-muted">
        {sent ? (
          <>
            ¿No se abrió WhatsApp?{" "}
            <a href={sent} target="_blank" rel="noopener" className="font-bold text-ink underline">
              Ábrelo aquí
            </a>
          </>
        ) : (
          "Se abre WhatsApp con tu mensaje listo para enviar."
        )}
      </p>
    </Panel>
  );
}
