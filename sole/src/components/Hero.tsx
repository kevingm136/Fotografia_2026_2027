import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { IconArrowRight, IconChevronLeft, IconChevronRight, IconPlayerPauseFilled, IconPlayerPlayFilled } from "@tabler/icons-react";
import { SLIDES, byId, type Slide } from "@/data";
import { asset, reduced, src } from "@/lib/format";
import { cn } from "@/lib/utils";

const N = SLIDES.length;
const DELAY = 6000;
const IW = 1536;
const IH = 864;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/* Pista física con un clon a cada lado: [último, 1..N, primero] */
const TRACK = [N - 1, ...SLIDES.map((_, i) => i), 0];

interface Geo {
  w: number;
  h: number;
  narrow: boolean;
}

function SlideView({
  slide,
  i,
  p,
  x,
  geo,
  mx,
  my,
  clone,
}: {
  slide: Slide;
  i: number;
  p: number;
  x: MotionValue<number>;
  geo: Geo;
  mx: MotionValue<number>;
  my: MotionValue<number>;
  clone: boolean;
}) {
  const { w, h, narrow } = geo;
  const s0 = Math.max(w / IW, h / IH);
  const fw = IW * s0;
  const fh = IH * s0;
  const left = clamp(w * (narrow ? 0.5 : 0.72) - (slide.shoe.x / 100) * fw, w - fw, 0);
  const top = clamp(h * 0.66 - (slide.shoe.y / 100) * fh, h - fh, 0);

  /* Desplazamiento de esta diapositiva respecto al centro: alimenta el parallax */
  const d = useTransform(x, (v) => v + p * w);
  const bgX = useTransform(d, (v) => -v * 0.12);
  const shoeX = useTransform([d, mx] as MotionValue<number>[], ([dv, m]: number[]) => dv * 0.2 + m * 18);
  const shoeY = useTransform(my, (m) => m * 10);
  const shoeR = useTransform(mx, (m) => slide.shoe.rot + m * 4);
  const textX = useTransform(d, (v) => v * 0.07);
  const textO = useTransform(d, (v) => 1 - Math.min(1, (Math.abs(v) / (w || 1)) * 1.6));

  const p0 = byId(slide.shoe.pid)!;
  const [sw, sh] = p0.dims.side;
  const dark = slide.tone === "dark";

  return (
    <div
      role="group"
      aria-roledescription="diapositiva"
      aria-label={`${i + 1} de ${N}`}
      aria-hidden={clone || undefined}
      inert={clone || undefined}
      className="relative h-full w-full shrink-0 overflow-hidden"
    >
      <motion.div className="absolute inset-0" style={{ x: bgX, scale: 1.12 }}>
        <div className="absolute" style={{ left, top, width: fw, height: fh }}>
          <img
            src={asset(slide.bg)}
            alt=""
            width={IW}
            height={IH}
            draggable={false}
            fetchPriority={i === 0 && !clone ? "high" : undefined}
            loading={i === 0 ? "eager" : "lazy"}
            className="absolute inset-0 h-full w-full select-none"
          />
          {/* Sombra de contacto y tenis apoyados sobre la superficie de la foto */}
          <div
            className="absolute rounded-[50%]"
            style={{
              left: `${slide.shoe.x - slide.shoe.w * 0.42}%`,
              width: `${slide.shoe.w * 0.84}%`,
              bottom: `${100 - slide.shoe.y - 0.6}%`,
              height: `${slide.shoe.w * 0.09}%`,
              background: "radial-gradient(closest-side, rgb(0 0 0 / 0.42), rgb(0 0 0 / 0.12) 60%, transparent)",
              filter: "blur(3px)",
            }}
          />
          <motion.img
            src={src(slide.shoe.pid, slide.shoe.cid, "side")}
            alt={`${p0.name} sobre ${slide.kicker.toLowerCase()}`}
            width={sw}
            height={sh}
            draggable={false}
            loading={i === 0 ? "eager" : "lazy"}
            className="absolute h-auto select-none"
            style={{
              left: `${slide.shoe.x - slide.shoe.w / 2}%`,
              width: `${slide.shoe.w}%`,
              bottom: `${100 - slide.shoe.y}%`,
              x: shoeX,
              y: shoeY,
              rotate: shoeR,
              transformOrigin: "50% 100%",
              filter: "drop-shadow(0 18px 14px rgb(0 0 0 / 0.18))",
            }}
          />
        </div>
      </motion.div>

      <motion.div
        style={{ x: textX, opacity: textO }}
        className={cn(
          "absolute z-10 max-w-[460px] rounded-[28px] p-5 sm:p-7",
          narrow ? "inset-x-3 top-3" : "top-1/2 left-8 -translate-y-1/2 lg:left-12",
          dark ? "glass-dark" : "glass",
          "glass-shine",
        )}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--gx", `${e.clientX - r.left}px`);
          e.currentTarget.style.setProperty("--gy", `${e.clientY - r.top}px`);
        }}
      >
        <p
          className={cn(
            "mb-3 inline-flex rounded-full px-3 py-1 text-[13px] font-extrabold tracking-[0.08em] uppercase",
            dark ? "bg-white/15" : "bg-ink/[0.06]",
          )}
        >
          {slide.kicker}
        </p>
        <h2 className="text-[30px] leading-[1.02] font-black tracking-[-0.035em] text-balance sm:text-[44px] lg:text-[52px]">
          {slide.title}
        </h2>
        <p className={cn("mt-3 hidden text-[15px] leading-snug text-pretty sm:block sm:text-[16px]", dark ? "text-white/80" : "text-ink-2")}>
          {slide.text}
        </p>
        <a
          href={slide.href}
          className={cn(
            "group mt-4 inline-flex h-12 sm:mt-5 items-center gap-2 rounded-full pr-2 pl-6 text-[15px] font-extrabold transition-transform active:scale-[0.97]",
            dark ? "bg-white text-[#171717]" : "bg-ink text-canvas",
          )}
        >
          {slide.cta}
          <span
            className={cn(
              "grid size-8 place-items-center rounded-full transition-transform duration-300 group-hover:translate-x-1",
              dark ? "bg-[#171717] text-white" : "bg-canvas text-ink",
            )}
          >
            <IconArrowRight size={17} stroke={2.2} />
          </span>
        </a>
      </motion.div>
    </div>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geo>({ w: 0, h: 0, narrow: false });
  const width = useRef(0);
  const x = useMotionValue(0);
  const phys = useRef(1);
  const ctrl = useRef<ReturnType<typeof animate> | null>(null);
  const startP = useRef(1);
  const dragged = useRef(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !reduced());
  const [hold, setHold] = useState(false);
  const [visible, setVisible] = useState(true);
  const [announce, setAnnounce] = useState(false);
  const mx = useSpring(0, { stiffness: 120, damping: 20 });
  const my = useSpring(0, { stiffness: 120, damping: 20 });

  const rebase = () => {
    const w = width.current;
    if (!w) return;
    if (phys.current >= N + 1) {
      phys.current -= N;
      x.set(x.get() + N * w);
    } else if (phys.current <= 0) {
      phys.current += N;
      x.set(x.get() - N * w);
    }
  };
  const moveTo = (p: number) => {
    const w = width.current;
    phys.current = clamp(p, 0, N + 1);
    setIndex((((phys.current - 1) % N) + N) % N);
    ctrl.current?.stop();
    ctrl.current = animate(x, -phys.current * w, reduced() ? { duration: 0 } : { type: "spring", stiffness: 190, damping: 30, mass: 1 });
    ctrl.current.then(rebase);
  };
  const step = (delta: number, user = true) => {
    ctrl.current?.stop();
    rebase();
    if (user) setAnnounce(true);
    moveTo(phys.current + delta);
  };
  const goTo = (i: number) => {
    ctrl.current?.stop();
    rebase();
    setAnnounce(true);
    moveTo(i + 1);
  };

  useLayoutEffect(() => {
    const el = viewport.current!;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      width.current = w;
      ctrl.current?.stop();
      rebase();
      x.set(-phys.current * w);
      setGeo({ w, h: el.clientHeight, narrow: w < 640 });
    });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(root.current!);
    const vis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const running = playing && !hold && visible;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => step(1, false), DELAY);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, running]);

  return (
    <section
      ref={root}
      id="inicio"
      aria-roledescription="carrusel"
      aria-label="Novedades Sole"
      className="relative mx-auto mt-3 max-w-[1480px] px-3"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || reduced()) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      onFocus={(e) => (e.target as HTMLElement).matches(":focus-visible") && setHold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setHold(false);
      }}
    >
      <div
        ref={viewport}
        className="relative h-[560px] overflow-hidden rounded-[32px] bg-stone sm:h-[clamp(460px,68vh,660px)]"
      >
        <motion.div
          className="flex h-full cursor-grab touch-pan-y active:cursor-grabbing"
          style={{ x }}
          drag="x"
          dragMomentum={false}
          dragElastic={0.18}
          onPointerDownCapture={() => (dragged.current = false)}
          onDragStart={() => {
            dragged.current = true;
            setHold(true);
            ctrl.current?.stop();
            startP.current = Math.round(-x.get() / (width.current || 1));
          }}
          onDragEnd={(_, info) => {
            const w = width.current || 1;
            const dir = info.offset.x < -w * 0.14 || info.velocity.x < -450 ? 1 : info.offset.x > w * 0.14 || info.velocity.x > 450 ? -1 : 0;
            if (dir) setAnnounce(true);
            setHold(false);
            moveTo(startP.current + dir);
          }}
          onClickCapture={(e) => {
            if (dragged.current) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          {geo.w > 0 &&
            TRACK.map((i, p) => (
              <SlideView
                key={p}
                slide={SLIDES[i]}
                i={i}
                p={p}
                x={x}
                geo={geo}
                mx={mx}
                my={my}
                clone={p === 0 || p === N + 1}
              />
            ))}
        </motion.div>

        {/* Controles */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 p-3 sm:p-5">
          <div className="glass pointer-events-auto flex items-center gap-1 rounded-full p-1.5">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              aria-label={playing ? "Pausar anuncios" : "Reproducir anuncios"}
              className="grid size-9 place-items-center rounded-full text-ink transition-colors hover:bg-surface/70"
            >
              {playing ? <IconPlayerPauseFilled size={15} /> : <IconPlayerPlayFilled size={15} />}
            </button>
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Ir al anuncio ${i + 1}: ${s.title}`}
                aria-current={i === index ? "true" : undefined}
                className="group grid h-9 place-items-center px-1"
              >
                <span
                  className={cn(
                    "relative block h-2 overflow-hidden rounded-full bg-ink/20 transition-[width,background-color] duration-500 ease-[cubic-bezier(.22,.8,.2,1)] group-hover:bg-ink/35",
                    i === index ? "w-10 bg-ink/25" : "w-2",
                  )}
                >
                  {i === index && (
                    <span
                      key={`${index}-${running}`}
                      className="absolute inset-y-0 left-0 rounded-full bg-ink"
                      style={{
                        width: running ? undefined : "100%",
                        animation: running ? `hero-progress ${DELAY}ms linear forwards` : undefined,
                      }}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
          <div className="pointer-events-auto hidden gap-2 sm:flex">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Anuncio anterior"
              className="glass grid size-12 place-items-center rounded-full text-ink transition-transform active:scale-95"
            >
              <IconChevronLeft size={22} stroke={2} />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Anuncio siguiente"
              className="glass grid size-12 place-items-center rounded-full text-ink transition-transform active:scale-95"
            >
              <IconChevronRight size={22} stroke={2} />
            </button>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live={announce ? "polite" : "off"} aria-atomic="true">
        Anuncio {index + 1} de {N}: {SLIDES[index].title}
      </p>
    </section>
  );
}
